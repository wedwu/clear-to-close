import { useQuery } from "@apollo/client/react";
import { formatCents } from "@ctc/loan-graph";
import { Button } from "@ctc/ui/components/button";
import { Input } from "@ctc/ui/components/input";
import { Label } from "@ctc/ui/components/label";
import { parties, PartyFlag, type Party } from "@ctc/ui/components/party-flag";
import { Progress } from "@ctc/ui/components/progress";
import { Skeleton } from "@ctc/ui/components/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@ctc/ui/components/table";
import { ToggleGroup, ToggleGroupItem } from "@ctc/ui/components/toggle-group";
import { TriangleAlertIcon } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { ClosingCountdown, isTight } from "../components/closing-countdown.tsx";
import { PipelineQuery } from "../lib/queries.ts";
import { usePageFocus } from "../lib/use-page-focus.ts";

const isParty = (value: string | null): value is Party => value !== null && Object.hasOwn(parties, value);

export function Pipeline() {
  const heading = usePageFocus<HTMLHeadingElement>();
  // Filters live in the URL, so a filtered view can be shared and survives the back button.
  const [params, setParams] = useSearchParams();
  const turn = params.get("turn");
  const owner = isParty(turn) ? turn : null;
  const search = params.get("q") ?? "";

  const { data, previousData, error, refetch } = useQuery(PipelineQuery, {
    variables: { owner, search },
    fetchPolicy: "cache-and-network",
  });
  const loans = (data ?? previousData)?.loans;

  const setParam = (name: string, value: string) =>
    setParams(
      (prev) => {
        if (value) prev.set(name, value);
        else prev.delete(name);
        return prev;
      },
      { replace: true, preventScrollReset: true },
    );

  return (
    <>
      <title>Pipeline | Clear to Close</title>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pt-6 pb-5">
        <div>
          <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold outline-none">
            Pipeline
          </h1>
          <p role="status" className="mt-1 text-sm text-muted-foreground">
            {loans
              ? `${loans.length} ${loans.length === 1 ? "loan" : "loans"}, soonest closing first`
              : "Loading loans"}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div className="grid gap-1.5">
            <span id="turn-label" className="text-sm font-medium">
              Whose turn
            </span>
            <ToggleGroup
              type="single"
              variant="outline"
              aria-labelledby="turn-label"
              spacing={1}
              className="flex-wrap"
              value={owner ?? "ALL"}
              onValueChange={(value) => value && setParam("turn", value === "ALL" ? "" : value)}
            >
              <ToggleGroupItem value="ALL" className="bg-card">
                Anyone
              </ToggleGroupItem>
              {Object.entries(parties).map(([value, { label }]) => (
                <ToggleGroupItem key={value} value={value} className="bg-card">
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="search">Search</Label>
            <Input
              id="search"
              type="search"
              className="w-64 bg-card"
              placeholder="Borrower, address or loan number"
              value={search}
              onChange={(e) => setParam("q", e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border bg-card">
        {error ? (
          <div role="alert" className="grid justify-items-start gap-3 p-6 text-sm">
            The pipeline did not load.
            <Button size="sm" onClick={() => void refetch()}>
              Try again
            </Button>
          </div>
        ) : !loans ? (
          <div className="grid gap-3 p-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : loans.length === 0 ? (
          <div className="grid justify-items-start gap-3 p-6 text-sm">
            No loans match these filters.
            <Button size="sm" variant="outline" onClick={() => setParams({}, { replace: true })}>
              Clear filters
            </Button>
          </div>
        ) : (
          <Table>
            <caption className="sr-only">Open loans, soonest closing first</caption>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead scope="col" className="pl-4">
                  Closes in
                </TableHead>
                <TableHead scope="col">Borrower</TableHead>
                <TableHead scope="col">Next step</TableHead>
                <TableHead scope="col">Cleared</TableHead>
                <TableHead scope="col">Rules</TableHead>
                <TableHead scope="col" className="pr-4 text-right">
                  Amount
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loans.map((loan) => {
                const failed = loan.rules.filter((r) => !r.passed);
                return (
                  <TableRow key={loan.id} className="relative">
                    <TableCell className="pl-4">
                      <ClosingCountdown days={loan.daysToClose} tight={isTight(loan)} />
                    </TableCell>
                    <th scope="row" className="p-2 text-left font-normal">
                      {/* The link covers the row, so the whole row is one target. */}
                      <Link
                        to={`/loans/${loan.id}`}
                        className="font-semibold outline-none after:absolute after:inset-0 focus-visible:after:rounded-sm focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
                      >
                        {loan.borrower}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {loan.id}, {loan.property}
                      </div>
                    </th>
                    <TableCell>
                      {loan.nextStep ? (
                        <span className="flex items-center gap-x-3 gap-y-1 max-sm:flex-col max-sm:items-start">
                          <PartyFlag party={loan.nextStep.owner} />
                          {loan.nextStep.label}
                        </span>
                      ) : (
                        "Ready to fund"
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-2 tabular-nums">
                        <Progress className="w-20" value={(100 * loan.clearedCount) / loan.totalCount} aria-hidden />
                        {loan.clearedCount} of {loan.totalCount}
                      </span>
                    </TableCell>
                    <TableCell>
                      {failed.length ? (
                        <span className="flex items-center gap-1.5 text-problem">
                          <TriangleAlertIcon aria-hidden className="size-4" />
                          {failed.map((r) => r.label).join(", ")}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">All pass</span>
                      )}
                    </TableCell>
                    <TableCell className="pr-4 text-right tabular-nums">
                      {formatCents(loan.amountCents).replace(/\.00$/, "")}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </>
  );
}
