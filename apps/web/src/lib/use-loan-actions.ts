import { useMutation } from "@apollo/client/react";
import { toast } from "sonner";
import type { LoanFieldsFragment } from "../generated/graphql.ts";
import { AcceptField, ClearCondition, CorrectField, ReopenCondition } from "./queries.ts";

export type Loan = LoanFieldsFragment;
export type Condition = Loan["conditions"][number];
export type LoanDocument = Loan["documents"][number];
export type Field = LoanDocument["fields"][number];

/** Says out loud what a change did elsewhere on the loan. Toasts are a live region. */
function reportRuleChanges(before: Loan, after: Loan) {
  for (const rule of after.rules) {
    const was = before.rules.find((r) => r.id === rule.id);
    if (!was || was.passed === rule.passed) continue;
    const reading = `${rule.label} is now ${rule.actual.toFixed(1)}${rule.unit}`;
    const added = after.conditions.find((c) => c.addedByRule === rule.label);
    const limit = `The ${rule.isMaximum ? "limit" : "minimum"} is ${rule.limit}${rule.unit}.`;
    if (rule.passed) toast.success(`${reading}, which passes. ${limit}`);
    else
      toast.warning(`${reading}. ${limit}`, {
        description: added && `Added to the checklist: ${added.label}.`,
        duration: 10_000,
      });
  }
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : "That did not save. Try again.");

/**
 * Nothing is disabled while saving: disabling the pressed button would drop keyboard focus, and
 * every mutation is safe to send twice.
 *
 * Each action resolves to an error message, or null when it saved.
 */
export function useLoanActions(loan: Loan) {
  const [accept] = useMutation(AcceptField);
  const [correct] = useMutation(CorrectField);
  const [clear] = useMutation(ClearCondition);
  const [reopen] = useMutation(ReopenCondition);

  const run = async (request: Promise<{ data?: { loan: Loan } | undefined }>): Promise<string | null> => {
    try {
      const { data } = await request;
      if (data) reportRuleChanges(loan, data.loan);
      return null;
    } catch (error) {
      return messageOf(error);
    }
  };

  const reopenCondition = async (id: string) => {
    const error = await run(reopen({ variables: { id } }));
    if (error) toast.error(error);
    return error;
  };

  return {
    acceptField: async (id: string) => {
      const error = await run(accept({ variables: { id } }));
      if (error) toast.error(error);
      return error;
    },
    /** The caller shows this error beside the input. */
    correctField: (id: string, value: string) => run(correct({ variables: { id, value } })),
    clearCondition: async (condition: Condition) => {
      const error = await run(clear({ variables: { id: condition.id } }));
      if (error) toast.error(error);
      else
        toast.success(`Cleared: ${condition.label}`, {
          action: { label: "Undo", onClick: () => void reopenCondition(condition.id) },
        });
      return error;
    },
    reopenCondition,
  };
}
