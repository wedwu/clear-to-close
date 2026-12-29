import { Button } from "@ctc/ui/components/button";
import { FormField } from "@ctc/ui/components/form-field";
import { cn } from "cn";
import { ArrowRightIcon, CheckIcon, PencilIcon, TriangleAlertIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { NotFound } from "../app.tsx";
import { useLoanActions, type Field, type LoanDocument } from "../lib/use-loan-actions.ts";
import { useLoan } from "./loan-layout.tsx";

const LOW_CONFIDENCE = 0.9;

export function DocumentReview() {
  const loan = useLoan();
  const { documentKey } = useParams();
  const doc = loan.documents.find((d) => d.id === `${loan.id}:${documentKey}`);
  return doc ? <Review key={doc.id} doc={doc} /> : <NotFound what="document" />;
}

function Review({ doc }: { doc: LoanDocument }) {
  const loan = useLoan();
  const actions = useLoanActions(loan);
  const [active, setActive] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const reviewed = useRef(false);

  const nextDoc = loan.documents.find((d) => d.id !== doc.id && d.unreviewedCount > 0);

  // Reviewing is one long run of decisions, so each one hands focus to the next.
  const advance = (id: string) => {
    reviewed.current = true;
    const at = doc.fields.findIndex((f) => f.id === id);
    const next = [...doc.fields.slice(at + 1), ...doc.fields.slice(0, at)].find((f) => f.status === "UNREVIEWED");
    if (next) list.current?.querySelector<HTMLElement>(`[data-accept="${next.id}"]`)?.focus();
  };

  return (
    <div className="grid items-start gap-8 lg:grid-cols-2">
      <figure className="rounded-sm border bg-paper px-6 py-8 text-paper-foreground shadow-md sm:px-10 lg:sticky lg:top-6">
        <figcaption className="mb-8 border-b-2 border-paper-foreground pb-3">
          <span className="block text-xl font-bold [font-stretch:116%]">{doc.issuer}</span>
          <span className="text-sm">{doc.title}</span>
        </figcaption>
        <dl className="text-sm">
          {doc.lines.map((line) => (
            <div
              key={line.label}
              className={cn(
                "-mx-2 flex flex-wrap justify-between gap-x-6 border-b border-paper-foreground/15 px-2 py-2.5 transition-colors",
                line.fieldId && line.fieldId === active && "bg-paper-mark",
              )}
            >
              <dt>{line.label}</dt>
              <dd className="font-semibold tabular-nums">{line.printed}</dd>
            </div>
          ))}
        </dl>
      </figure>

      <section aria-labelledby="review-title">
        <h2 id="review-title" className="text-base font-semibold">
          Check what the AI read
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          Compare each value with the page. The loan uses these numbers.
        </p>
        <ul ref={list} className="rounded-lg border bg-card">
          {doc.fields.map((field) => (
            <li
              key={field.id}
              className="border-b p-4 last:border-b-0"
              onFocus={() => setActive(field.id)}
              onPointerEnter={() => setActive(field.id)}
            >
              <FieldReview
                field={field}
                onAccept={async () => {
                  if (!(await actions.acceptField(field.id))) advance(field.id);
                }}
                onCorrect={async (value) => {
                  const error = await actions.correctField(field.id, value);
                  if (!error) advance(field.id);
                  return error;
                }}
              />
            </li>
          ))}
        </ul>
        {doc.unreviewedCount === 0 && (
          <div className="mt-4 rounded-lg border bg-cleared-soft p-4">
            <h3
              ref={(el) => {
                if (el && reviewed.current) el.focus();
              }}
              tabIndex={-1}
              className="text-sm font-semibold text-cleared outline-none"
            >
              {doc.title} reviewed
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {nextDoc && (
                <Button asChild size="sm">
                  <Link
                    to={`../documents/${nextDoc.id.split(":")[1]}`}
                    relative="path"
                    onClick={() => document.getElementById("main")?.focus()}
                  >
                    Next: {nextDoc.title}
                    <ArrowRightIcon aria-hidden />
                  </Link>
                </Button>
              )}
              <Button asChild size="sm" variant="outline">
                <Link to={`/loans/${loan.id}`}>Back to checklist</Link>
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

interface FieldReviewProps {
  field: Field;
  onAccept: () => void;
  /** Resolves to an error message, or null when saved. */
  onCorrect: (value: string) => Promise<string | null>;
}

function FieldReview({ field, onAccept, onCorrect }: FieldReviewProps) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!editing) return;
    input.current?.focus();
    input.current?.select();
  }, [editing]);

  const close = () => {
    setEditing(false);
    setError(undefined);
  };
  const cancel = () => {
    close();
    // The button is back after this render.
    requestAnimationFrame(() => editButton.current?.focus());
  };

  if (editing) {
    return (
      <form
        noValidate
        className="grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const problem = await onCorrect(input.current!.value);
          if (problem) {
            setError(problem);
            input.current?.focus();
          } else close();
        }}
      >
        <FormField
          ref={input}
          label={field.label}
          hint="Type it exactly as printed on the page."
          error={error}
          defaultValue={field.value}
          inputMode={field.kind === "MONEY" ? "decimal" : "text"}
          autoComplete="off"
          onKeyDown={(e) => e.key === "Escape" && cancel()}
        />
        <div className="flex gap-2">
          <Button type="submit" size="sm">
            Save correction
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={cancel}>
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  const open = field.status === "UNREVIEWED";
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{field.label}</p>
        <p className="font-semibold tabular-nums">{field.value}</p>
        {open && field.confidence < LOW_CONFIDENCE && (
          <p className="mt-1 inline-flex items-center gap-1.5 rounded-sm bg-caution-soft px-1.5 py-0.5 text-xs font-medium text-caution">
            <TriangleAlertIcon aria-hidden className="size-3.5" />
            Hard to read, {Math.round(field.confidence * 100)}% sure
          </p>
        )}
        {field.status === "ACCEPTED" && (
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-cleared">
            <CheckIcon aria-hidden className="size-3.5" />
            Accepted
          </p>
        )}
        {field.status === "CORRECTED" && (
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-cleared">
            <PencilIcon aria-hidden className="size-3.5" />
            Corrected from {field.extracted}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        {open && (
          <Button size="sm" data-accept={field.id} aria-label={`Accept ${field.label}`} onClick={onAccept}>
            Accept
          </Button>
        )}
        <Button
          ref={editButton}
          size="sm"
          variant={open ? "outline" : "ghost"}
          aria-label={`${open ? "Correct" : "Change"} ${field.label}`}
          onClick={() => setEditing(true)}
        >
          {open ? "Correct" : "Change"}
        </Button>
      </div>
    </div>
  );
}
