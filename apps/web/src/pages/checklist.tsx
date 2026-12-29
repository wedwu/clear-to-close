import { LimitMeter } from "@ctc/ui/components/limit-meter";
import { PartyFlag } from "@ctc/ui/components/party-flag";
import { Progress } from "@ctc/ui/components/progress";
import { StatusMark } from "@ctc/ui/components/status-mark";
import { cn } from "cn";
import { useRef } from "react";
import { ConditionAction } from "../components/condition-action.tsx";
import { useLoanActions, type Condition } from "../lib/use-loan-actions.ts";
import { useLoan } from "./loan-layout.tsx";

const groups = [
  { status: "READY", title: "Ready to work on" },
  { status: "BLOCKED", title: "Waiting on something else" },
  { status: "CLEARED", title: "Cleared" },
] as const;

export function Checklist() {
  const loan = useLoan();
  const actions = useLoanActions(loan);
  const headings = useRef<Partial<Record<Condition["status"], HTMLHeadingElement | null>>>({});
  const labels = new Map(loan.conditions.map((c) => [c.id, c]));

  // A cleared or reopened row leaves its group and takes the pressed button with it.
  const keepFocus = async (from: Condition["status"], action: Promise<string | null>) => {
    if (!(await action)) headings.current[from]?.focus();
  };

  return (
    <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="grid gap-8">
        {groups.map(({ status, title }) => {
          const rows = loan.conditions.filter((c) => c.status === status);
          return (
            <section
              key={status}
              aria-labelledby={`group-${status}`}
              className={cn(rows.length === 0 && status !== "READY" && "hidden")}
            >
              <h2
                id={`group-${status}`}
                ref={(el) => {
                  headings.current[status] = el;
                }}
                tabIndex={-1}
                className="mb-2.5 text-base font-semibold outline-none"
              >
                {title} <span className="font-normal text-muted-foreground tabular-nums">{rows.length}</span>
              </h2>
              {rows.length === 0 ? (
                <p className="rounded-lg border bg-cleared-soft p-4 text-sm font-medium text-cleared">
                  Every condition is cleared. This loan is ready to fund.
                </p>
              ) : (
                <ul className="ml-3 rounded-lg border bg-card">
                  {rows.map((c) => (
                    <li
                      key={c.id}
                      className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b py-3 pr-4 last:border-b-0"
                    >
                      {/* The tab hangs off the edge of the sheet, as it does on paper. */}
                      <PartyFlag
                        party={c.owner}
                        className={cn("-ml-3", status === "CLEARED" && "bg-secondary text-secondary-foreground")}
                      />
                      <div className="min-w-48 flex-1">
                        <p className="text-sm font-semibold">{c.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {status === "BLOCKED"
                            ? `After: ${c.dependsOn
                                .map((id) => labels.get(id)!)
                                .filter((d) => d.status !== "CLEARED")
                                .map((d) => d.label.toLowerCase())
                                .join(", ")}`
                            : c.detail}
                        </p>
                        {c.addedByRule && (
                          <p className="mt-0.5 text-xs font-medium text-caution">
                            Added because the {c.addedByRule.toLowerCase()} rule failed
                          </p>
                        )}
                      </div>
                      {/* On a phone the action wraps, and lines up with the text above it. */}
                      <div className="max-sm:basis-full max-sm:pl-27">
                        {status === "BLOCKED" ? (
                          <StatusMark status="BLOCKED" />
                        ) : (
                          <ConditionAction
                            condition={c}
                            loanId={loan.id}
                            onClear={() => void keepFocus(status, actions.clearCondition(c))}
                            onReopen={() => void keepFocus("READY", actions.reopenCondition(c.id))}
                          />
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <aside className="grid gap-6 rounded-lg border bg-card p-5" aria-labelledby="rules-title">
        <div>
          <p id="cleared-count" className="mb-2 text-sm">
            <span className="font-semibold tabular-nums">
              {loan.clearedCount} of {loan.totalCount}
            </span>{" "}
            conditions cleared
          </p>
          <Progress value={(100 * loan.clearedCount) / loan.totalCount} aria-labelledby="cleared-count" />
        </div>
        <h2 id="rules-title" className="text-base font-semibold">
          Underwriting rules
        </h2>
        {loan.rules.map(({ id, label, actual, limit, isMaximum, unit, passed }) => (
          <LimitMeter key={id} {...{ label, actual, limit, isMaximum, unit, passed }} />
        ))}
      </aside>
    </div>
  );
}
