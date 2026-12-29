import { PartyFlag } from "@ctc/ui/components/party-flag";
import { StatusMark } from "@ctc/ui/components/status-mark";
import { cn } from "cn";
import { useMemo, useState } from "react";
import { ConditionAction } from "../components/condition-action.tsx";
import { related, routeGraph, type Point } from "../lib/route.ts";
import { useLoanActions } from "../lib/use-loan-actions.ts";
import { useLoan } from "./loan-layout.tsx";

const card = { width: 184, height: 84 };
const gap = { x: 34, y: 14 };
const left = (p: Point) => p.col * (card.width + gap.x);
const top = (p: Point) => p.row * (card.height + gap.y);

/** A smooth line from the right edge of one card to the left edge of another, straight through empty lanes. */
function linePath(points: Point[]): string {
  const y = (p: Point) => top(p) + card.height / 2;
  let d = "";
  points.forEach((p, i) => {
    if (i === 0) {
      d = `M ${left(p) + card.width} ${y(p)}`;
      return;
    }
    const previous = points[i - 1]!;
    const x1 = left(previous) + card.width;
    const x2 = left(p);
    d += ` C ${x1 + gap.x / 2} ${y(previous)}, ${x2 - gap.x / 2} ${y(p)}, ${x2} ${y(p)}`;
    if (i < points.length - 1) d += ` H ${x2 + card.width}`;
  });
  return d;
}

export function PathToClose() {
  const loan = useLoan();
  const actions = useLoanActions(loan);
  const [picked, setPicked] = useState<string | null>(null);

  const nodes = useMemo(
    () => loan.conditions.map((c) => ({ id: c.id, name: c.label, upstream: c.dependsOn })),
    [loan.conditions],
  );
  const graph = useMemo(() => routeGraph(nodes), [nodes]);
  const byId = new Map(loan.conditions.map((c) => [c.id, c]));

  // Falls back when the picked condition left the loan, for example after a rule started passing.
  const selected = byId.get(picked ?? "") ?? byId.get(loan.nextStep?.id ?? "") ?? loan.conditions.at(-1)!;
  const route = useMemo(() => related(nodes, selected.id), [nodes, selected.id]);

  const width = graph.columns * (card.width + gap.x) - gap.x;
  const height = graph.rows * (card.height + gap.y) - gap.y;
  const ordered = [...loan.conditions].sort((a, b) => {
    const [p, q] = [graph.nodes.get(a.id)!, graph.nodes.get(b.id)!];
    return p.col - q.col || p.row - q.row;
  });

  return (
    <section aria-labelledby="path-title">
      <div className="mb-5 flex min-h-20 flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-lg border bg-card px-5 py-3">
        <div aria-live="polite">
          <h2 id="path-title" className="text-base font-semibold">
            {selected.label}
          </h2>
          <p className="text-sm text-muted-foreground">{selected.detail}</p>
        </div>
        <div className="flex items-center gap-5">
          <StatusMark status={selected.status} />
          <ConditionAction
            condition={selected}
            loanId={loan.id}
            onClear={() => {
              setPicked(selected.id);
              void actions.clearCondition(selected);
            }}
            onReopen={() => {
              setPicked(selected.id);
              void actions.reopenCondition(selected.id);
            }}
          />
        </div>
      </div>

      {/* Focusable, because a scrolling region has to be reachable by keyboard. */}
      <div
        role="region"
        aria-label="Map of conditions, left to right"
        tabIndex={0}
        className="overflow-x-auto rounded-lg p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="relative" style={{ width, height }}>
          <svg aria-hidden width={width} height={height} className="absolute inset-0 fill-none">
            {[...graph.edges]
              .map((e) => ({ ...e, on: route.has(e.from) && route.has(e.to) }))
              // Highlighted lines last, so they draw on top.
              .sort((a, b) => Number(a.on) - Number(b.on))
              .map(({ from, to, points, on }) => (
                <path
                  key={`${from}>${to}`}
                  d={linePath(points)}
                  className={cn(
                    "transition-[stroke] duration-200",
                    !on
                      ? "stroke-border stroke-[1.5]"
                      : byId.get(from)!.status === "CLEARED"
                        ? "stroke-cleared stroke-[2.5]"
                        : "stroke-foreground stroke-[2.5]",
                  )}
                />
              ))}
          </svg>
          <ol>
            {ordered.map((c) => {
              const at = graph.nodes.get(c.id)!;
              const on = route.has(c.id);
              return (
                <li key={c.id} className="absolute" style={{ left: left(at), top: top(at), ...card }}>
                  <button
                    type="button"
                    aria-pressed={c.id === selected.id}
                    onClick={() => setPicked(c.id)}
                    className={cn(
                      "flex size-full flex-col items-start justify-between rounded-md border bg-card py-2 pr-2 text-left outline-none transition-colors hover:border-input focus-visible:ring-3 focus-visible:ring-ring",
                      on && "border-input",
                      c.id === selected.id && "border-foreground ring-1 ring-foreground",
                    )}
                  >
                    <PartyFlag
                      party={c.owner}
                      className={cn("h-5 w-24", c.status === "CLEARED" && "bg-secondary text-secondary-foreground")}
                    />
                    <span className="pl-2 text-[13px] leading-tight font-semibold">{c.label}</span>
                    <StatusMark status={c.status} className="pl-2" />
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
