import { createLoanSchema } from "@ctc/loan-graph";
import { graphql } from "graphql";
import { describe, expect, it } from "vitest";
import type { GraphNode } from "./layout.ts";
import { related, routeGraph } from "./route.ts";

const node = (id: string, ...upstream: string[]): GraphNode => ({ id, name: id, upstream });

async function loanGraphs(everyRuleFails = false): Promise<[string, GraphNode[]][]> {
  const schema = createLoanSchema();
  if (everyRuleFails) {
    // The widest map there is: each failed rule adds a condition.
    for (const [field, value] of [
      ["paystub:income", "2000"],
      ["bank:balance", "100"],
      ["appraisal:value", "300000"],
    ]) {
      await graphql({ schema, source: `mutation { correctField(id: "2041:${field}", value: "${value}") { id } }` });
    }
  }
  const { data } = await graphql({ schema, source: "{ loans { id conditions { id label dependsOn } } }" });
  const loans = data!.loans as { id: string; conditions: { id: string; label: string; dependsOn: string[] }[] }[];
  return loans.map((l) => [l.id, l.conditions.map((c) => ({ id: c.id, name: c.label, upstream: c.dependsOn }))]);
}

describe("routeGraph", () => {
  it("gives a line that skips a column its own lane", () => {
    const g = routeGraph([node("a"), node("b", "a"), node("c", "b", "a")]);
    const long = g.edges.find((e) => e.from === "a" && e.to === "c")!;
    expect(long.points.map((p) => p.col)).toEqual([0, 1, 2]);
    expect(long.points[1]!.row).not.toBe(g.nodes.get("b")!.row);
  });

  it("never runs a line behind a card, on any seeded loan", async () => {
    for (const [, nodes] of [...(await loanGraphs()), ...(await loanGraphs(true))]) {
      const g = routeGraph(nodes);
      const cards = new Set([...g.nodes.values()].map((p) => `${p.col},${p.row}`));
      expect(cards.size).toBe(nodes.length);
      for (const e of g.edges)
        for (const p of e.points.slice(1, -1)) expect(cards.has(`${p.col},${p.row}`)).toBe(false);
    }
  });

  it("draws every seeded loan without crossing lines", async () => {
    for (const [id, nodes] of [...(await loanGraphs()), ...(await loanGraphs(true))]) {
      const segments = routeGraph(nodes).edges.flatMap((e) =>
        e.points.slice(1).map((b, i) => [e.points[i]!, b] as const),
      );
      const crossings = segments.flatMap(([a, b], i) =>
        segments.slice(i + 1).filter(([c, d]) => a.col === c.col && (a.row - c.row) * (b.row - d.row) < 0),
      );
      expect(crossings, id).toHaveLength(0);
    }
  });
});

describe("related", () => {
  it("follows lines both ways but not sideways", () => {
    const nodes = [node("a"), node("b"), node("c", "a", "b"), node("d", "c"), node("e", "a")];
    expect([...related(nodes, "c")].sort()).toEqual(["a", "b", "c", "d"]);
    expect([...related(nodes, "a")].sort()).toEqual(["a", "c", "d", "e"]);
  });
});
