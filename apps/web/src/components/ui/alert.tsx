import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type AlertTone = "info" | "success" | "warning" | "error";

const tones: Record<AlertTone, { box: string; icon: string; Icon: typeof Info }> = {
  info: { box: "border-line-strong bg-surface-200", icon: "text-teal", Icon: Info },
  success: { box: "border-checked-in bg-checked-in-soft", icon: "text-checked-in", Icon: CircleCheck },
  warning: { box: "border-warning bg-warning-soft", icon: "text-warning", Icon: TriangleAlert },
  error: { box: "border-error bg-error-soft", icon: "text-error", Icon: CircleAlert },
};

type AlertProps = { tone?: AlertTone; title: string; children?: ReactNode; className?: string };

/** Inline, never a pop-up. The title says what happened, the body says what to do next. */
export function Alert({ tone = "info", title, children, className }: AlertProps) {
  const { box, icon, Icon } = tones[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-md border p-4", box, className)}
    >
      <Icon size={20} aria-hidden="true" className={cn("mt-0.5 shrink-0", icon)} />
      <div>
        <div className="font-semibold">{title}</div>
        {children ? <div className="text-small text-ink-muted">{children}</div> : null}
      </div>
    </div>
  );
}
