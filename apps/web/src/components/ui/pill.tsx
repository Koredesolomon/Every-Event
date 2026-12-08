import { Check, Clock, X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type PillTone = "free" | "success" | "warning" | "error" | "neutral" | "draft" | "accent";

const tones: Record<PillTone, string> = {
  free: "bg-teal-soft text-teal",
  success: "bg-checked-in-soft text-checked-in",
  warning: "bg-warning-soft text-warning",
  error: "border border-error bg-error-soft text-error",
  neutral: "bg-surface-200 text-ink-muted",
  draft: "bg-surface-200 text-ink",
  // Lime is a fill; its text is always the dark ink, in both themes.
  accent: "bg-lime text-[#0f1f1f]",
};

type PillProps = { tone?: PillTone; icon?: ReactNode; className?: string; children: ReactNode };

/** Status is always words plus colour, never colour alone. */
export function Pill({ tone = "neutral", icon, className, children }: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-label whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

const icon = { size: 14, "aria-hidden": true } as const;

export type RegistrationStatus =
  | "free"
  | "confirmed"
  | "pending_transfer"
  | "already_checked_in"
  | "payment_failed"
  | "cancelled"
  | "draft"
  | "sample";

/** The status pills used across registrations, payments and tickets. */
export function StatusPill({ status, className }: { status: RegistrationStatus; className?: string }) {
  switch (status) {
    case "free":
      return <Pill tone="free" className={className}>Free</Pill>;
    case "confirmed":
      return <Pill tone="success" icon={<Check {...icon} />} className={className}>Confirmed</Pill>;
    case "pending_transfer":
      return <Pill tone="warning" icon={<Clock {...icon} />} className={className}>Pending transfer</Pill>;
    case "already_checked_in":
      return <Pill tone="warning" icon={<Clock {...icon} />} className={className}>Already checked in</Pill>;
    case "payment_failed":
      return <Pill tone="error" icon={<X {...icon} />} className={className}>Payment failed</Pill>;
    case "cancelled":
      return <Pill tone="neutral" className={className}>Cancelled</Pill>;
    case "draft":
      return <Pill tone="draft" className={className}>Draft</Pill>;
    case "sample":
      return <Pill tone="neutral" className={className}>Sample data</Pill>;
  }
}

/** "12 left". Lime, shown when a space count is low. */
export function SeatsLeftPill({ count, className }: { count: number; className?: string }) {
  return <Pill tone="accent" className={className}>{count} left</Pill>;
}
