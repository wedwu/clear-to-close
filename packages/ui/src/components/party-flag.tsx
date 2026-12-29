import { cn } from "cn";

export const parties = {
  BORROWER: { label: "Borrower", className: "bg-flag-borrower" },
  PROCESSOR: { label: "Processor", className: "bg-flag-processor" },
  UNDERWRITER: { label: "Underwriter", className: "bg-flag-underwriter" },
  TITLE: { label: "Title", className: "bg-flag-title" },
} as const;

export type Party = keyof typeof parties;

/**
 * The adhesive "sign here" tab from a paper closing package. Its color says whose turn it is,
 * and the name is always printed on it, so color is never the only signal.
 */
export function PartyFlag({
  party,
  className,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & { party: Party }) {
  return (
    <span
      data-slot="party-flag"
      data-party={party}
      className={cn(
        "inline-flex h-5.5 w-26 shrink-0 items-center pr-3 pl-2 text-xs font-semibold text-flag-foreground [clip-path:polygon(0_0,calc(100%-9px)_0,100%_50%,calc(100%-9px)_100%,0_100%)] forced-colors:border",
        parties[party].className,
        className,
      )}
      {...props}
    >
      {parties[party].label}
    </span>
  );
}
