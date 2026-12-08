"use client";

import { Ban, Check, Clock, Inbox, X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Loading placeholder. Match the shape of the final content; keep loaded content visible while refreshing. */
export function Skeleton({ className, ...props }: ComponentProps<"span">) {
  return <span aria-hidden="true" className={cn("block animate-pulse rounded-md bg-line", className)} {...props} />;
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={cn("flex flex-col gap-2.5 rounded-md border border-line bg-card p-4", className)}
    >
      <Skeleton className="h-4 w-3/5" />
      <Skeleton className="h-3 w-[90%]" />
      <Skeleton className="h-3 w-2/5" />
    </div>
  );
}

type EmptyStateProps = { title: string; children?: ReactNode; action?: ReactNode; icon?: ReactNode; className?: string };

/** Icon, one sentence, one primary action. */
export function EmptyState({ title, children, action, icon, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2 rounded-md border border-dashed border-line-strong bg-card p-6 text-center",
        className,
      )}
    >
      <span className="text-teal">{icon ?? <Inbox size={28} aria-hidden="true" />}</span>
      <div className="font-semibold">{title}</div>
      {children ? <div className="text-small text-ink-muted">{children}</div> : null}
      {action}
    </div>
  );
}

type ToastProps = { message: string; actionLabel?: string; onAction?: () => void; className?: string };

/** Bottom of the screen, about 5 seconds, announced politely. Placement and timing belong to the caller. */
export function Toast({ message, actionLabel, onAction, className }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("inline-flex items-center gap-2.5 rounded-md bg-ink px-4 py-3 text-surface-100", className)}
    >
      <Check size={18} aria-hidden="true" />
      {message}
      {actionLabel ? (
        <button type="button" onClick={onAction} className="ml-4 min-h-0 cursor-pointer border-0 bg-transparent p-0 font-semibold text-teal-soft">
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export type CheckInStatus = "valid" | "already" | "wrong_event" | "cancelled";

const results: Record<CheckInStatus, { box: string; Icon: typeof Check; title: string; iconClass: string }> = {
  valid: { box: "bg-checked-in-soft", Icon: Check, title: "Valid", iconClass: "text-checked-in" },
  already: { box: "bg-warning-soft", Icon: Clock, title: "Already checked in", iconClass: "text-warning" },
  wrong_event: { box: "bg-error-soft", Icon: X, title: "Wrong event", iconClass: "text-error" },
  cancelled: { box: "bg-surface-200", Icon: Ban, title: "Cancelled", iconClass: "text-ink-muted" },
};

type CheckInResultProps = { status: CheckInStatus; detail: ReactNode; className?: string };

/** Full-width, large, icon plus words, readable in sunlight and without colour. Never shows payment amounts. */
export function CheckInResult({ status, detail, className }: CheckInResultProps) {
  const { box, Icon, title, iconClass } = results[status];
  return (
    <div
      role="status"
      aria-live="assertive"
      className={cn("flex min-h-[130px] flex-col gap-2 rounded-[12px] p-5 text-ink", box, className)}
    >
      <Icon size={32} strokeWidth={2.5} aria-hidden="true" className={iconClass} />
      <div className="font-display text-h2">{title}</div>
      <div className="text-small">{detail}</div>
    </div>
  );
}
