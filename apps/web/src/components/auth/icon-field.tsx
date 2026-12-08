import { CircleAlert, type LucideIcon } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type IconFieldProps = ComponentProps<"input"> & {
  icon: LucideIcon;
  /** Read by screen readers, and shown as the placeholder. */
  label: string;
  hint?: ReactNode;
  error?: ReactNode;
};

/** An underlined field with a leading icon. The label is hidden visually, the placeholder repeats it. */
export function IconField({ icon: Icon, label, hint, error, className, id: idProp, ...props }: IconFieldProps) {
  const auto = useId();
  const id = idProp ?? auto;
  const note = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div
        className={cn(
          "flex items-center gap-3 border-b border-line-strong focus-within:border-b-2 focus-within:border-teal",
          error && "border-b-2 border-error focus-within:border-error",
        )}
      >
        <Icon size={22} aria-hidden="true" className="shrink-0 text-ink-muted" />
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <input
          id={id}
          placeholder={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={note}
          className="min-h-12 w-full min-w-0 bg-transparent text-body text-ink outline-none placeholder:text-ink-muted"
          {...props}
        />
      </div>
      {error ? (
        <span id={`${id}-error`} aria-live="polite" className="flex items-center gap-1.5 text-small text-error">
          <CircleAlert size={16} aria-hidden="true" className="shrink-0" />
          {error}
        </span>
      ) : hint ? (
        <span id={`${id}-hint`} className="text-small text-ink-muted">
          {hint}
        </span>
      ) : null}
    </div>
  );
}
