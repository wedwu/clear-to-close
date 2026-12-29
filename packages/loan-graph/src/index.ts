import { makeExecutableSchema } from "@graphql-tools/schema";
import { GraphQLError } from "graphql";
import typeDefs from "./schema.graphql?raw";
import {
  conditionId,
  deriveConditions,
  dropStaleSignOffs,
  evaluateRules,
  fieldsOf,
  fieldValue,
  monthlyPayment,
  stepsInSequence,
  type DocumentRecord,
  type LoanRecord,
  type Party,
} from "./model.ts";
import { formatCents, parseCents } from "./money.ts";
import { createLoans } from "./seed.ts";

export { formatCents, parseCents };

const reject = (message: string) => new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });

function documentView(loan: LoanRecord, d: DocumentRecord) {
  const id = `${loan.id}:${d.key}`;
  return {
    id,
    title: d.title,
    issuer: d.issuer,
    lines: d.lines.map((l) => ({
      label: l.label,
      printed: l.printed,
      fieldId: l.field ? `${id}:${l.field.key}` : null,
    })),
    fields: d.lines.flatMap(({ label, field: f }) =>
      f
        ? [
            {
              id: `${id}:${f.key}`,
              label,
              kind: f.kind,
              extracted: f.extracted,
              value: fieldValue(f),
              confidence: f.confidence,
              status: f.status,
            },
          ]
        : [],
    ),
    unreviewedCount: fieldsOf(d).filter((f) => f.status === "UNREVIEWED").length,
  };
}

function loanView(loan: LoanRecord) {
  const conditions = deriveConditions(loan);
  const documents = loan.documents.map((d) => documentView(loan, d));
  return {
    id: loan.id,
    borrower: loan.borrower,
    property: loan.property,
    program: loan.program,
    amountCents: loan.amountCents,
    priceCents: loan.priceCents,
    ratePercent: loan.ratePercent,
    daysToClose: loan.daysToClose,
    monthlyPaymentCents: monthlyPayment(loan),
    stepsInSequence: stepsInSequence(conditions),
    clearedCount: conditions.filter((c) => c.status === "CLEARED").length,
    totalCount: conditions.length,
    nextStep: conditions.find((c) => c.status === "READY") ?? null,
    conditions,
    documents,
    // Rule ids are per loan so the client cache keeps each loan's result apart.
    rules: evaluateRules(loan).map((r) => ({ ...r, id: `${loan.id}:${r.id}` })),
  };
}

/** An executable schema over its own in-memory loans. Each call starts from fresh seed data. */
export function createLoanSchema() {
  const loans = createLoans();

  const findLoan = (id: string) => {
    const loan = loans.find((l) => l.id === id.split(":")[0]);
    if (!loan) throw reject("That loan does not exist.");
    return loan;
  };

  const findField = (id: string) => {
    const loan = findLoan(id);
    const [, documentKey, fieldKey] = id.split(":");
    const doc = loan.documents.find((d) => d.key === documentKey);
    const field = doc && fieldsOf(doc).find((f) => f.key === fieldKey);
    if (!field) throw reject("That field does not exist.");
    return { loan, field };
  };

  const findCondition = (id: string) => {
    const loan = findLoan(id);
    const condition = deriveConditions(loan).find((c) => conditionId(loan, c.key) === id);
    if (!condition) throw reject("That condition is no longer on this loan.");
    if (condition.documentId) throw reject("This condition clears when its document is reviewed.");
    return { loan, condition };
  };

  const finish = (loan: LoanRecord) => {
    dropStaleSignOffs(loan);
    return loanView(loan);
  };

  return makeExecutableSchema({
    typeDefs,
    resolvers: {
      Query: {
        loans: (_: unknown, args: { owner?: Party | null; search?: string | null }) => {
          const search = args.search?.trim().toLowerCase() ?? "";
          return loans
            .map(loanView)
            .filter((l) => !args.owner || l.nextStep?.owner === args.owner)
            .filter((l) => !search || `${l.id} ${l.borrower} ${l.property}`.toLowerCase().includes(search))
            .sort((a, b) => a.daysToClose - b.daysToClose);
        },
        loan: (_: unknown, { id }: { id: string }) => {
          const loan = loans.find((l) => l.id === id);
          return loan ? loanView(loan) : null;
        },
      },
      Mutation: {
        acceptField: (_: unknown, { id }: { id: string }) => {
          const { loan, field } = findField(id);
          if (field.status === "UNREVIEWED") field.status = "ACCEPTED";
          return finish(loan);
        },
        correctField: (_: unknown, { id, value }: { id: string; value: string }) => {
          const { loan, field } = findField(id);
          let next = value.trim();
          if (!next) throw reject("Enter a value.");
          if (field.kind === "MONEY") {
            const cents = parseCents(next);
            if (!cents) throw reject("Enter a dollar amount above zero, such as 9,150.00.");
            next = formatCents(cents);
          }
          if (next === field.extracted) {
            field.status = "ACCEPTED";
            delete field.correction;
          } else {
            field.status = "CORRECTED";
            field.correction = next;
          }
          return finish(loan);
        },
        clearCondition: (_: unknown, { id }: { id: string }) => {
          const { loan, condition } = findCondition(id);
          if (condition.status === "BLOCKED") throw reject("Other conditions have to clear first.");
          loan.signedOff.add(condition.key);
          return finish(loan);
        },
        reopenCondition: (_: unknown, { id }: { id: string }) => {
          const { loan, condition } = findCondition(id);
          loan.signedOff.delete(condition.key);
          return finish(loan);
        },
      },
    },
  });
}
