import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Surface, 1px line, 10px radius, 20 to 24px padding. */
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-md border border-line bg-card p-5", className)} {...props} />;
}

type StatCardProps = { label: string; value: ReactNode; note?: ReactNode; className?: string };

/** A headline number. Numbers use Fraunces; money is written ₦5,000. */
export function StatCard({ label, value, note, className }: StatCardProps) {
  return (
    <Card className={className}>
      <div className="text-small text-ink-muted">{label}</div>
      <div className="font-display text-h1 tabular-nums">{value}</div>
      {note ? <div className="text-small text-ink-muted">{note}</div> : null}
    </Card>
  );
}
