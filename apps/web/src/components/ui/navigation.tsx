import Link from "next/link";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

type TabItem = { href: string; label: string; current?: boolean };

/** Tabs for sections inside a screen. The current tab is bold and underlined, not just coloured. */
export function Tabs({ items, label, className }: { items: TabItem[]; label: string; className?: string }) {
  return (
    <nav aria-label={label} className={cn("flex gap-1 overflow-x-auto border-b border-line", className)}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.current ? "page" : undefined}
          className={cn(
            "-mb-px flex min-h-11 items-center border-b-[3px] px-4 font-semibold whitespace-nowrap no-underline",
            item.current ? "border-teal text-teal" : "border-transparent text-ink-muted hover:text-ink",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

/** Event wizard steps. `current` is the 1-based number of the step being worked on. */
export function WizardSteps({ steps, current, className }: { steps: string[]; current: number; className?: string }) {
  return (
    <ol className={cn("m-0 flex list-none flex-wrap items-center gap-x-7 gap-y-3 p-0", className)}>
      {steps.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li key={label} aria-current={active ? "step" : undefined} className="flex items-center gap-2">
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full text-small font-semibold",
                done || active ? "bg-teal text-on-teal" : "border border-line-strong text-ink-muted",
              )}
            >
              {done ? <Check size={16} aria-hidden="true" /> : n}
            </span>
            <span className={cn(active ? "font-semibold" : "text-ink-muted")}>
              {label}
              {done ? <span className="sr-only"> (done)</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
