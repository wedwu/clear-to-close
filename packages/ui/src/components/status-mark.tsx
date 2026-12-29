import { cn } from "cn";
import { CheckIcon, CircleDotIcon, LockIcon } from "lucide-react";

const statuses = {
  CLEARED: { label: "Cleared", Icon: CheckIcon, className: "text-cleared" },
  READY: { label: "Ready", Icon: CircleDotIcon, className: "text-foreground" },
  BLOCKED: { label: "Waiting", Icon: LockIcon, className: "text-muted-foreground" },
} as const;

export type Status = keyof typeof statuses;

export function StatusMark({
  status,
  className,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & { status: Status }) {
  const { label, Icon, className: tone } = statuses[status];
  return (
    <span
      data-slot="status-mark"
      className={cn("inline-flex items-center gap-1.5 text-xs font-medium", tone, className)}
      {...props}
    >
      <Icon aria-hidden className="size-3.5" />
      {label}
    </span>
  );
}
