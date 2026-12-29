import { graphql } from "graphql";
import { beforeEach, describe, expect, it } from "vitest";
import { createLoanSchema, parseCents } from "./index.ts";
import { steps } from "./model.ts";
import { monthlyPrincipalAndInterest } from "./money.ts";

let schema: ReturnType<typeof createLoanSchema>;
beforeEach(() => {
  schema = createLoanSchema();
});

const loanFields = `id clearedCount totalCount stepsInSequence
  rules { id actual passed } conditions { key status dependsOn addedByRule }
  documents { id fields { id value status } }`;

/* eslint-disable @typescript-eslint/no-explicit-any */
async function run(source: string, name: string): Promise<any> {
  const result = await graphql({ schema, source });
  if (result.errors) throw result.errors[0];
  return (result.data as any)[name];
}
const act = (name: string, args: string) => run(`mutation { ${name}(${args}) { ${loanFields} } }`, name);
const status = (loan: any, key: string) => loan.conditions.find((c: any) => c.key === key)?.status;
const rule = (loan: any, id: string) => loan.rules.find((r: any) => r.id.endsWith(`:${id}`));

async function acceptAll(loanId: string) {
  let loan = await run(`{ loan(id: "${loanId}") { ${loanFields} } }`, "loan");
  for (const f of loan.documents.flatMap((d: any) => d.fields)) loan = await act("acceptField", `id: "${f.id}"`);
  return loan;
}

describe("money", () => {
  it.each([
    ["9,150", 915000],
    ["$9150.5", 915050],
    [" 0.07 ", 7],
  ])("reads %s", (text, cents) => {
    expect(parseCents(text)).toBe(cents);
  });
  it.each(["", "-5", "9,15", "1.234", "abc", "99999999999"])("rejects %j", (text) => {
    expect(parseCents(text)).toBeNull();
  });
  it("matches a published payment example", () => {
    // $100,000 at 6% for 30 years is $599.55 a month.
    expect(monthlyPrincipalAndInterest(10_000_000, 6)).toBe(59955);
  });
});

describe("checklist", () => {
  it("lists every dependency before the step that needs it", () => {
    steps.forEach((s, i) => {
      for (const d of s.dependsOn) expect(steps.findIndex((x) => x.key === d)).toBeLessThan(i);
      for (const d of s.dependsOn) expect(steps.some((x) => x.key === d)).toBe(true);
    });
  });

  it("clears a document condition once every field is reviewed", async () => {
    await act("acceptField", 'id: "2041:bank:holder"');
    const loan = await act("acceptField", 'id: "2041:bank:balance"');
    expect(status(loan, "assets")).toBe("CLEARED");
    expect(status(loan, "gift")).toBe("READY");
  });

  it("refuses to clear a blocked condition", async () => {
    await expect(act("clearCondition", 'id: "2041:approval"')).rejects.toThrow("Other conditions have to clear first.");
  });

  it("refuses to clear a document condition by hand", async () => {
    await expect(act("clearCondition", 'id: "2041:income"')).rejects.toThrow("document is reviewed");
  });

  it("can take every seeded loan all the way to signing", async () => {
    const ids = (await run("{ loans { id } }", "loans")).map((l: any) => l.id);
    expect(ids).toHaveLength(8);
    for (const id of ids) {
      let loan = await acceptAll(id);
      for (let i = 0; i < 20; i++) {
        const next = loan.conditions.find((c: any) => c.status === "READY");
        if (!next) break;
        loan = await act("clearCondition", `id: "${id}:${next.key}"`);
      }
      expect(loan.clearedCount).toBe(loan.totalCount);
      expect(loan.stepsInSequence).toBe(0);
    }
  });
});

describe("a correction changes the loan", () => {
  it("adds an underwriter condition when the real income breaks the limit", async () => {
    const before = await run(`{ loan(id: "2041") { ${loanFields} } }`, "loan");
    expect(rule(before, "dti").passed).toBe(true);
    expect(status(before, "dti-exception")).toBeUndefined();

    const after = await act("correctField", 'id: "2041:paystub:income", value: "9150"');
    expect(rule(after, "dti")).toMatchObject({ actual: 45.2, passed: false });
    expect(status(after, "dti-exception")).toBe("BLOCKED");
    expect(after.totalCount).toBe(before.totalCount + 1);
  });

  it("does not revive downstream sign-offs after the correction is undone", async () => {
    await acceptAll("2041");
    for (const key of ["employment", "gift", "approval"]) await act("clearCondition", `id: "2041:${key}"`);
    let loan = await act("correctField", 'id: "2041:paystub:income", value: "9150"');
    expect(status(loan, "approval")).toBe("BLOCKED");
    expect(status(loan, "employment")).toBe("CLEARED");
    loan = await act("correctField", 'id: "2041:paystub:income", value: "9750"');
    expect(status(loan, "approval")).toBe("READY");
  });

  it("rejects values it cannot use and leaves the loan alone", async () => {
    await expect(act("correctField", 'id: "2041:paystub:income", value: "lots"')).rejects.toThrow("dollar amount");
    await expect(act("correctField", 'id: "2041:paystub:income", value: "0"')).rejects.toThrow("above zero");
    const loan = await run(`{ loan(id: "2041") { ${loanFields} } }`, "loan");
    expect(rule(loan, "dti").actual).toBe(42.4);
  });
});

describe("pipeline", () => {
  it("sorts by closing date and filters by who acts next", async () => {
    const all = await run("{ loans { daysToClose } }", "loans");
    const days = all.map((l: any) => l.daysToClose);
    expect(days).toEqual([...days].sort((a, b) => a - b));
    const title = await run("{ loans(owner: TITLE) { nextStep { owner } } }", "loans");
    for (const l of title) expect(l.nextStep.owner).toBe("TITLE");
  });

  it("searches borrower, loan number and address", async () => {
    for (const q of ["marisol", "2041", "duluth"]) {
      expect((await run(`{ loans(search: "${q}") { id } }`, "loans")).map((l: any) => l.id)).toEqual(["2041"]);
    }
  });
});
