import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Props = {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  /** Fill the whole window (outside the app shell). */
  full?: boolean;
  tone?: "neutral" | "error";
};

/** One calm full-page message: what happened, what to do next. */
export function StateScreen({ icon, title, children, actions, full, tone = "neutral" }: Props) {
  return (
    <main
      className={cn(
        "px-page flex flex-col items-center justify-center gap-3 py-16 text-center",
        full ? "min-h-dvh" : "min-h-[60dvh]",
      )}
    >
      <span
        className={cn(
          "flex size-14 items-center justify-center rounded-pill",
          tone === "error" ? "bg-error-soft text-error" : "bg-teal-soft text-teal",
        )}
      >
        {icon}
      </span>
      <h1 className="text-h2">{title}</h1>
      {children ? <p className="max-w-prose text-ink-muted">{children}</p> : null}
      {actions ? <div className="mt-2 flex flex-wrap justify-center gap-3">{actions}</div> : null}
    </main>
  );
}
