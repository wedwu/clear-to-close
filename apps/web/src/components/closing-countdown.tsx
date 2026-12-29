import { cn } from "cn";
import { TriangleAlertIcon } from "lucide-react";

export const isTight = (loan: { stepsInSequence: number; daysToClose: number }) =>
  loan.stepsInSequence > loan.daysToClose;

export function ClosingCountdown({ days, tight, className }: { days: number; tight: boolean; className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 font-semibold tabular-nums", tight && "text-problem", className)}
    >
      {days} {days === 1 ? "day" : "days"}
      {tight && (
        <>
          <TriangleAlertIcon aria-hidden className="size-4" />
          <span className="sr-only">(fewer days than steps left)</span>
        </>
      )}
    </span>
  );
}
