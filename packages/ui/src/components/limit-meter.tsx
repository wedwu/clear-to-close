import { cn } from "cn";
import { CheckIcon, TriangleAlertIcon } from "lucide-react";

export interface LimitMeterProps extends Omit<React.ComponentProps<"div">, "children"> {
  label: string;
  actual: number;
  limit: number;
  /** True when actual must stay at or under limit, false when it must reach it. */
  isMaximum: boolean;
  unit: string;
  passed: boolean;
}

/** A measured value against its limit. The text carries the result; the bar is decoration. */
export function LimitMeter({ label, actual, limit, isMaximum, unit, passed, className, ...props }: LimitMeterProps) {
  // The limit sits at two thirds of the track, leaving room to show how far over a value is.
  const at = (n: number) => Math.min(100, (n / limit) * 66.7);
  const Icon = passed ? CheckIcon : TriangleAlertIcon;
  return (
    <div data-slot="limit-meter" className={cn("grid gap-1.5", className)} {...props}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm">{label}</span>
        <span className="text-lg font-semibold tabular-nums">
          {actual.toFixed(1)}
          {unit}
        </span>
      </div>
      <div aria-hidden className="relative h-1.5 rounded-full bg-secondary">
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-500 ease-out",
            passed ? "bg-cleared" : "bg-problem",
          )}
          style={{ width: `${at(actual)}%` }}
        />
        <div className="absolute -inset-y-1 w-0.5 bg-foreground" style={{ left: `${at(limit)}%` }} />
      </div>
      <p
        className={cn("flex items-center gap-1 text-xs", passed ? "text-muted-foreground" : "font-medium text-problem")}
      >
        <Icon aria-hidden className="size-3.5" />
        {isMaximum ? (passed ? "Within" : "Over") : passed ? "Meets" : "Under"} the {limit}
        {unit} {isMaximum ? "limit" : "minimum"}
      </p>
    </div>
  );
}
