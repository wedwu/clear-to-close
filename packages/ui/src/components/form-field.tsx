import * as React from "react";
import { cn } from "cn";

import { Input } from "@ctc/ui/components/input";
import { Label } from "@ctc/ui/components/label";

/** Label, input, hint and error, already wired together for assistive technology. */
export function FormField({
  label,
  hint,
  error,
  className,
  id,
  ...props
}: React.ComponentProps<"input"> & { label: string; hint?: string; error?: string }) {
  const fallback = React.useId();
  const inputId = id ?? fallback;
  const describedBy = [hint && `${inputId}-hint`, error && `${inputId}-error`].filter(Boolean).join(" ");
  return (
    <div data-slot="form-field" className={cn("grid gap-1.5", className)}>
      <Label htmlFor={inputId}>{label}</Label>
      <Input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...props}
      />
      {hint && (
        <p id={`${inputId}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${inputId}-error`} role="alert" className="text-xs font-medium text-problem">
          {error}
        </p>
      )}
    </div>
  );
}
