import { useQuery } from "@apollo/client/react";
import { formatCents } from "@ctc/loan-graph";
import { Button } from "@ctc/ui/components/button";
import { Skeleton } from "@ctc/ui/components/skeleton";
import { cn } from "cn";
import { ChevronLeftIcon } from "lucide-react";
import { Link, NavLink, Outlet, useOutletContext, useParams } from "react-router";
import { NotFound } from "../app.tsx";
import { ClosingCountdown, isTight } from "../components/closing-countdown.tsx";
import { LoanQuery } from "../lib/queries.ts";
import type { Loan } from "../lib/use-loan-actions.ts";
import { usePageFocus } from "../lib/use-page-focus.ts";

export const useLoan = () => useOutletContext<Loan>();

export function LoanLayout() {
  const { loanId = "" } = useParams();
  const { data, error, refetch } = useQuery(LoanQuery, { variables: { id: loanId } });

  if (error) {
    return (
      <div role="alert" className="grid justify-items-start gap-3 py-16">
        This loan did not load.
        <Button onClick={() => void refetch()}>Try again</Button>
      </div>
    );
  }
  if (!data)
    return (
      <div role="status" aria-label="Loading loan" className="grid gap-4 pt-6">
        <Skeleton className="h-24" />
        <Skeleton className="h-96" />
      </div>
    );
  if (!data.loan) return <NotFound what="loan" />;
  return <Workspace key={data.loan.id} loan={data.loan} />;
}

function Workspace({ loan }: { loan: Loan }) {
  const heading = usePageFocus<HTMLHeadingElement>();
  const tight = isTight(loan);
  const facts = [
    ["Loan", formatCents(loan.amountCents).replace(/\.00$/, "")],
    ["Rate", `${loan.ratePercent}%`],
    ["Monthly payment", formatCents(loan.monthlyPaymentCents)],
  ];
  return (
    <>
      <title>{`${loan.borrower} | Clear to Close`}</title>
      <Link
        to="/"
        className="mt-2 inline-flex items-center gap-1 rounded-sm text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeftIcon aria-hidden className="size-4" />
        Pipeline
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4 pt-3 pb-5">
        <div>
          <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold outline-none">
            {loan.borrower}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {loan.id}, {loan.property}
          </p>
        </div>
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          {facts.map(([term, value]) => (
            <div key={term}>
              <dt className="text-xs text-muted-foreground">{term}</dt>
              <dd className="font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
          <div>
            <dt className="text-xs text-muted-foreground">Closes in</dt>
            <dd>
              <ClosingCountdown days={loan.daysToClose} tight={tight} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Steps left in a row</dt>
            <dd className={cn("font-semibold tabular-nums", tight && "text-problem")}>{loan.stepsInSequence}</dd>
          </div>
        </dl>
      </div>
      <nav aria-label="Loan" className="mb-6 flex flex-wrap gap-x-6 border-b">
        {[
          { to: "", label: "Checklist", count: loan.totalCount - loan.clearedCount },
          { to: "path", label: "Path to close", count: 0 },
          ...loan.documents.map((d) => ({
            to: `documents/${d.id.split(":")[1]}`,
            label: d.title,
            count: d.unreviewedCount,
          })),
        ].map(({ to, label, count }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              cn(
                "-mb-px flex items-center gap-1.5 border-b-2 border-transparent py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground",
                isActive && "border-primary text-foreground",
              )
            }
          >
            {label}
            {count > 0 && (
              <span className="rounded-full bg-secondary px-1.5 text-xs text-secondary-foreground tabular-nums">
                {count}
                <span className="sr-only"> open</span>
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      <Outlet context={loan} />
    </>
  );
}
