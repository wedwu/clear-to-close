import { Button } from "@ctc/ui/components/button";
import { ArrowRightIcon } from "lucide-react";
import { Link } from "react-router";
import type { Condition } from "../lib/use-loan-actions.ts";

interface Props {
  condition: Condition;
  loanId: string;
  onClear: () => void;
  onReopen: () => void;
}

/** The one thing you can do to a condition right now. Blocked conditions have none. */
export function ConditionAction({ condition, loanId, onClear, onReopen }: Props) {
  if (condition.documentId && condition.status !== "BLOCKED") {
    const open = condition.status === "READY";
    const text = open ? "Review document" : "View document";
    return (
      <Button asChild size="sm" variant={open ? "default" : "ghost"}>
        <Link
          to={`/loans/${loanId}/documents/${condition.documentId.split(":")[1]}`}
          aria-label={`${text} for ${condition.label}`}
        >
          {text}
          {open && <ArrowRightIcon aria-hidden />}
        </Link>
      </Button>
    );
  }
  if (condition.status === "READY") {
    return (
      <Button size="sm" variant="outline" aria-label={`Mark cleared ${condition.label}`} onClick={onClear}>
        Mark cleared
      </Button>
    );
  }
  if (condition.status === "CLEARED") {
    return (
      <Button size="sm" variant="ghost" aria-label={`Reopen ${condition.label}`} onClick={onReopen}>
        Reopen
      </Button>
    );
  }
  return null;
}
