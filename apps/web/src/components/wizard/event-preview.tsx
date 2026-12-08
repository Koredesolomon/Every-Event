import { CalendarDays, MapPin } from "lucide-react";
import { readableOn, type EventPatch } from "@everyevent/shared";
import { formatDay, formatTime } from "@/lib/format";

type Props = {
  type: "free" | "paid";
  title?: string;
  category?: string;
  hostedBy?: string;
  description?: string;
  venue?: string;
  online?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  branding?: EventPatch["branding"];
};

const fontStack = { Fraunces: "var(--font-fraunces), Georgia, serif", Lora: "var(--font-lora), Georgia, serif", Figtree: "var(--font-figtree), system-ui, sans-serif" } as const;

/** What attendees will see, drawn from the draft. It is a sketch, not the real event page. */
export function EventPreview({ type, title, category, hostedBy, description, venue, online, startsAt, endsAt, branding }: Props) {
  const custom = branding?.mode === "custom";
  const main = custom ? (branding?.main ?? "#0f5c5c") : "#0f5c5c";
  const accent = custom ? (branding?.accent ?? "#c7db5a") : "#c7db5a";
  const heading = custom ? fontStack[branding?.headingFont ?? "Fraunces"] : fontStack.Fraunces;
  const on = readableOn(main).text;
  const initials = (hostedBy ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-small font-semibold">Live preview</span>
        <span className="text-label font-normal text-ink-muted">What people will see</span>
      </div>
      <div className="overflow-hidden rounded-lg border border-line bg-surface-100">
        <div className="relative flex h-[120px] items-end p-3" style={{ background: main, color: on }}>
          <span className="absolute inset-x-0 bottom-0 h-1.5" style={{ background: accent }} />
          <div className="flex items-center gap-2.5 pb-1.5 text-small font-semibold">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-label" style={{ color: main }}>
              {initials || "EE"}
            </span>
            {hostedBy || "Your church"}
          </div>
        </div>
        <div className="flex flex-col gap-2.5 p-4">
          <div className="flex items-center gap-2 text-small">
            <span
              className="rounded-pill px-2.5 py-1 text-label"
              style={type === "free" ? { background: `${main}1f`, color: main } : { background: "#e9f1f1", color: "#0f1f1f" }}
            >
              {type === "free" ? "Free" : "Paid"}
            </span>
            {category ? <span className="text-ink-muted">{category}</span> : null}
          </div>
          <div className="text-[24px] leading-[30px] font-semibold tracking-[-0.01em]" style={{ fontFamily: heading }}>
            {title ? title : <span className="font-normal text-ink-muted">Your event title</span>}
          </div>
          {startsAt ? (
            <div className="flex gap-2 text-small">
              <CalendarDays size={18} strokeWidth={1.5} aria-hidden="true" className="shrink-0" style={{ color: main }} />
              <span>
                {formatDay(startsAt)}, {formatTime(startsAt)}
                {endsAt ? ` to ${formatTime(endsAt)} WAT` : " WAT"}
              </span>
            </div>
          ) : null}
          {venue || online ? (
            <div className="flex gap-2 text-small">
              <MapPin size={18} strokeWidth={1.5} aria-hidden="true" className="shrink-0" style={{ color: main }} />
              <span>{online ? "Online" : venue}</span>
            </div>
          ) : null}
          {description ? <p className="line-clamp-4 text-small text-ink-muted">{description}</p> : null}
          <div
            className="mt-2 flex min-h-12 items-center justify-center rounded-md text-button font-semibold"
            style={{ background: main, color: on }}
          >
            Register
          </div>
          <div className="pt-1.5 text-center text-label font-normal text-ink-muted">Powered by EveryEvent</div>
        </div>
      </div>
    </div>
  );
}
