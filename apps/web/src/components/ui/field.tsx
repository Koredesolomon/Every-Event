import { ChevronDown, CircleAlert } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

const control =
  "box-border w-full min-h-12 rounded-sm border border-line-strong bg-field px-3 text-body text-ink placeholder:text-ink-muted " +
  "disabled:border-line disabled:bg-surface-200 disabled:text-ink-muted";
const controlError = "border-2 border-error";

type FieldShellProps = {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
  children: ReactNode;
};

function FieldShell({ id, label, hint, error, className, children }: FieldShellProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-small font-semibold">
        {label}
      </label>
      {children}
      {hint && !error ? (
        <span id={`${id}-hint`} className="text-small text-ink-muted">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={`${id}-error`} aria-live="polite" className="flex items-center gap-1.5 text-small text-error">
          <CircleAlert size={16} aria-hidden="true" className="shrink-0" />
          {error}
        </span>
      ) : null}
    </div>
  );
}

function describedBy(id: string, hint: ReactNode, error: ReactNode) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

type CommonProps = { label: string; hint?: ReactNode; error?: ReactNode };

/** Label above, hint below, 48px tall. Errors say what to do. */
export function TextField({
  label,
  hint,
  error,
  className,
  id: idProp,
  ...props
}: CommonProps & ComponentProps<"input">) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cn(control, error && controlError)}
        {...props}
      />
    </FieldShell>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  className,
  id: idProp,
  rows = 3,
  ...props
}: CommonProps & ComponentProps<"textarea">) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cn(control, "resize-y py-3", error && controlError)}
        {...props}
      />
    </FieldShell>
  );
}

export function SelectField({
  label,
  hint,
  error,
  className,
  id: idProp,
  children,
  ...props
}: CommonProps & ComponentProps<"select">) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          className={cn(control, "appearance-none pr-10", error && controlError)}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          size={20}
          aria-hidden="true"
          className="pointer-events-none absolute top-3.5 right-3 text-ink-muted"
        />
      </div>
    </FieldShell>
  );
}
