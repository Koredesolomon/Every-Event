import { cn } from "@/lib/cn";

/** A label, a bar and "98 of 120 came". The bar is decorative; the words carry the numbers. */
export function BarRow({ label, value, of, note, href }: { label: string; value: number; of: number; note?: string; href?: string }) {
  const pct = of === 0 ? 0 : Math.min(100, Math.round((value / of) * 100));
  const inner = (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{label}</span>
        <span className="text-small text-ink-muted tabular-nums">
          {value} of {of} {note ?? "came"}
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded bg-surface-200" aria-hidden="true">
        <div className="h-full rounded bg-teal" style={{ width: `${pct}%` }} />
      </div>
    </>
  );
  const cls = "flex flex-col gap-1.5 py-2";
  return href ? (
    <a href={href} className={cn(cls, "text-ink no-underline hover:text-ink")}>
      {inner}
    </a>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** Check-ins per hour. Heights are relative to the busiest hour. */
export function TimelineChart({ points }: { points: { label: string; count: number }[] }) {
  const max = Math.max(...points.map((p) => p.count), 1);
  const peak = points.reduce((a, b) => (b.count > a.count ? b : a), points[0]!);
  return (
    <figure className="m-0 flex flex-col gap-2">
      <div role="img" aria-label={`Check-ins per hour. The busiest hour was ${peak.label}, with ${peak.count}.`} className="flex h-32 items-end gap-1.5">
        {points.map((p) => (
          <div key={p.label} className="flex h-full min-w-0 flex-1 flex-col justify-end" title={`${p.label}: ${p.count}`}>
            <div className="rounded-t bg-teal" style={{ height: `${Math.max(3, (p.count / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="flex gap-1.5 text-[11px] leading-4 text-ink-muted" aria-hidden="true">
        {points.map((p) => (
          <span key={p.label} className="min-w-0 flex-1 truncate text-center">
            {p.label}
          </span>
        ))}
      </div>
    </figure>
  );
}
