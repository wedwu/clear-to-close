import { monthlyPrincipalAndInterest, parseCents } from "./money.ts";

export type Party = "BORROWER" | "PROCESSOR" | "UNDERWRITER" | "TITLE";
export type ConditionStatus = "CLEARED" | "READY" | "BLOCKED";

/** Everything the store keeps. Statuses, rules and counts are always derived from this. */
export interface LoanRecord {
  id: string;
  borrower: string;
  property: string;
  program: string;
  amountCents: number;
  priceCents: number;
  ratePercent: number;
  escrowCents: number;
  debtsCents: number;
  daysToClose: number;
  documents: DocumentRecord[];
  /** Keys of conditions someone signed off by hand. */
  signedOff: Set<string>;
}

export interface DocumentRecord {
  key: string;
  title: string;
  issuer: string;
  lines: { label: string; printed: string; field?: FieldRecord }[];
}

export interface FieldRecord {
  key: string;
  kind: "MONEY" | "TEXT";
  extracted: string;
  confidence: number;
  status: "UNREVIEWED" | "ACCEPTED" | "CORRECTED";
  correction?: string;
}

export interface RuleResult {
  id: string;
  label: string;
  actual: number;
  limit: number;
  isMaximum: boolean;
  unit: string;
  passed: boolean;
}

export interface Condition {
  id: string;
  key: string;
  label: string;
  detail: string;
  owner: Party;
  status: ConditionStatus;
  dependsOn: string[];
  documentId: string | null;
  addedByRule: string | null;
}

export const fieldValue = (f: FieldRecord) => f.correction ?? f.extracted;

export const fieldsOf = (d: DocumentRecord) => d.lines.flatMap((l) => (l.field ? [l.field] : []));

export const monthlyPayment = (loan: LoanRecord) =>
  monthlyPrincipalAndInterest(loan.amountCents, loan.ratePercent) + loan.escrowCents;

function moneyField(loan: LoanRecord, documentKey: string, fieldKey: string): number {
  const doc = loan.documents.find((d) => d.key === documentKey);
  const field = doc && fieldsOf(doc).find((f) => f.key === fieldKey);
  const cents = field && parseCents(fieldValue(field));
  if (cents == null) throw new Error(`${loan.id} has no usable ${documentKey}.${fieldKey}`);
  return cents;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Compared at the precision shown on screen, so a displayed 45.0% never fails a 45% limit. */
export function evaluateRules(loan: LoanRecord): RuleResult[] {
  const income = moneyField(loan, "paystub", "income");
  const balance = moneyField(loan, "bank", "balance");
  const appraised = moneyField(loan, "appraisal", "value");
  const payment = monthlyPayment(loan);
  const closingCosts = Math.round(loan.amountCents * 0.02);
  const cashToClose = loan.priceCents - loan.amountCents + closingCosts;

  const rule = (id: string, label: string, actual: number, limit: number, isMaximum: boolean, unit: string) => {
    const shown = round1(actual);
    return { id, label, actual: shown, limit, isMaximum, unit, passed: isMaximum ? shown <= limit : shown >= limit };
  };

  return [
    // A zero income would divide to Infinity, which GraphQL cannot serialize.
    rule(
      "dti",
      "Debt-to-income",
      Math.min(999, (100 * (payment + loan.debtsCents)) / Math.max(income, 1)),
      45,
      true,
      "%",
    ),
    rule(
      "ltv",
      "Loan-to-value",
      Math.min(999, (100 * loan.amountCents) / Math.max(Math.min(loan.priceCents, appraised), 1)),
      80,
      true,
      "%",
    ),
    rule("reserves", "Reserves after closing", Math.max(0, (balance - cashToClose) / payment), 2, false, " mo"),
  ];
}

interface Step {
  key: string;
  label: string;
  detail: string;
  owner: Party;
  dependsOn: string[];
  document?: string;
  /** Only part of the loan while this rule fails. */
  whenFails?: string;
}

/** The checklist. Order here is the order inside each status group on screen. */
export const steps: Step[] = [
  {
    key: "income",
    label: "Verify income",
    detail: "Check the paystub values the extraction read.",
    owner: "PROCESSOR",
    dependsOn: [],
    document: "paystub",
  },
  {
    key: "assets",
    label: "Verify assets",
    detail: "Check the bank statement values the extraction read.",
    owner: "PROCESSOR",
    dependsOn: [],
    document: "bank",
  },
  {
    key: "appraisal",
    label: "Review appraisal",
    detail: "Check the appraised value and property details.",
    owner: "UNDERWRITER",
    dependsOn: [],
    document: "appraisal",
  },
  {
    key: "insurance",
    label: "Send home insurance",
    detail: "Declarations page with the lender listed as mortgagee.",
    owner: "BORROWER",
    dependsOn: [],
  },
  {
    key: "title-search",
    label: "Search title",
    detail: "Look for open liens and judgments on the property.",
    owner: "TITLE",
    dependsOn: [],
  },
  {
    key: "employment",
    label: "Call employer",
    detail: "Confirm the borrower still works there.",
    owner: "PROCESSOR",
    dependsOn: ["income"],
  },
  {
    key: "dti-exception",
    label: "Approve income exception",
    detail: "Debt-to-income is over the limit. Approve with compensating factors.",
    owner: "UNDERWRITER",
    dependsOn: ["income"],
    whenFails: "dti",
  },
  {
    key: "gift",
    label: "Sign gift letter",
    detail: "States that the down payment gift is not a loan.",
    owner: "BORROWER",
    dependsOn: ["assets"],
  },
  {
    key: "reserves-exception",
    label: "Approve reserves exception",
    detail: "Reserves are under the minimum. Approve with compensating factors.",
    owner: "UNDERWRITER",
    dependsOn: ["assets"],
    whenFails: "reserves",
  },
  {
    key: "mortgage-insurance",
    label: "Order mortgage insurance",
    detail: "Loan-to-value is over the limit, so coverage is required.",
    owner: "PROCESSOR",
    dependsOn: ["appraisal"],
    whenFails: "ltv",
  },
  {
    key: "title-clear",
    label: "Clear title exceptions",
    detail: "Release or insure over anything the search found.",
    owner: "TITLE",
    dependsOn: ["title-search"],
  },
  {
    key: "approval",
    label: "Give final approval",
    detail: "Review the full file and sign off on the loan.",
    owner: "UNDERWRITER",
    dependsOn: [
      "income",
      "assets",
      "appraisal",
      "employment",
      "dti-exception",
      "gift",
      "reserves-exception",
      "mortgage-insurance",
    ],
  },
  {
    key: "clear-to-close",
    label: "Issue clear to close",
    detail: "Every condition before closing is met.",
    owner: "UNDERWRITER",
    dependsOn: ["approval", "insurance", "title-clear"],
  },
  {
    key: "disclosure",
    label: "Send Closing Disclosure",
    detail: "The borrower must have it three business days before signing.",
    owner: "PROCESSOR",
    dependsOn: ["clear-to-close"],
  },
  {
    key: "signing",
    label: "Sign closing package",
    detail: "Borrower signs with the title company.",
    owner: "BORROWER",
    dependsOn: ["disclosure"],
  },
];

/** Drops a dependency already implied by a longer route, so the map shows only lines that matter. */
function withoutImplied(active: Step[]): Map<string, string[]> {
  const byKey = new Map(active.map((s) => [s.key, s]));
  const direct = (key: string) => byKey.get(key)!.dependsOn.filter((d) => byKey.has(d));
  const reaches = (from: string, target: string): boolean =>
    direct(from).some((d) => d === target || reaches(d, target));
  return new Map(
    active.map((s) => {
      const deps = direct(s.key);
      return [s.key, deps.filter((d) => !deps.some((other) => other !== d && reaches(other, d)))];
    }),
  );
}

export const conditionId = (loan: LoanRecord, key: string) => `${loan.id}:${key}`;

export function deriveConditions(loan: LoanRecord): Condition[] {
  const rules = evaluateRules(loan);
  const failed = new Set(rules.filter((r) => !r.passed).map((r) => r.id));
  const active = steps.filter((s) => !s.whenFails || failed.has(s.whenFails));
  const dependencies = withoutImplied(active);
  const status = new Map<string, ConditionStatus>();

  // `steps` lists every dependency before the step that needs it, so one pass is enough.
  return active.map((s) => {
    const deps = dependencies.get(s.key)!;
    const doc = s.document ? loan.documents.find((d) => d.key === s.document) : undefined;
    const done = doc ? fieldsOf(doc).every((f) => f.status !== "UNREVIEWED") : loan.signedOff.has(s.key);
    const open = deps.every((d) => status.get(d) === "CLEARED");
    status.set(s.key, !open ? "BLOCKED" : done ? "CLEARED" : "READY");
    return {
      id: conditionId(loan, s.key),
      key: s.key,
      label: s.label,
      detail: s.detail,
      owner: s.owner,
      status: status.get(s.key)!,
      dependsOn: deps.map((d) => conditionId(loan, d)),
      documentId: doc ? `${loan.id}:${doc.key}` : null,
      addedByRule: s.whenFails ? rules.find((r) => r.id === s.whenFails)!.label : null,
    };
  });
}

export function stepsInSequence(conditions: Condition[]): number {
  const depth = new Map<string, number>();
  for (const c of conditions) {
    const before = Math.max(0, ...c.dependsOn.map((d) => depth.get(d) ?? 0));
    depth.set(c.id, before + (c.status === "CLEARED" ? 0 : 1));
  }
  return Math.max(0, ...depth.values());
}

/**
 * Forgets sign-offs that no longer hold. If a corrected value reopens something upstream,
 * whoever signed off downstream has to look again; the old sign-off must not come back by itself.
 */
export function dropStaleSignOffs(loan: LoanRecord): void {
  const cleared = new Set(
    deriveConditions(loan)
      .filter((c) => c.status === "CLEARED")
      .map((c) => c.key),
  );
  for (const key of loan.signedOff) if (!cleared.has(key)) loan.signedOff.delete(key);
}
