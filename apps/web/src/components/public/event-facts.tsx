import { CalendarDays, MapPin, Users } from "lucide-react";
import type { PublicEventDto } from "@everyevent/shared";
import { formatDay, formatTime } from "@/lib/format";

function Fact({ icon: Icon, title, detail }: { icon: typeof Users; title: string; detail?: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon size={20} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0 text-teal" />
      <div>
        <div className="font-semibold tabular-nums">{title}</div>
        {detail ? <div className="text-small text-ink-muted tabular-nums">{detail}</div> : null}
      </div>
    </div>
  );
}

/** When, where and how many spaces. The same block on the event page and the confirmation. */
export function EventFacts({ event }: { event: Pick<PublicEventDto, "startsAt" | "endsAt" | "online" | "venue" | "address" | "capacity" | "spacesLeft"> }) {
  return (
    <div className="flex flex-col gap-4 rounded-md border border-line bg-card p-4">
      {event.startsAt ? (
        <Fact
          icon={CalendarDays}
          title={formatDay(event.startsAt)}
          detail={`${formatTime(event.startsAt)}${event.endsAt ? ` to ${formatTime(event.endsAt)}` : ""} WAT`}
        />
      ) : null}
      <Fact icon={MapPin} title={event.online ? "Online" : event.venue || "Venue to be confirmed"} detail={event.online ? "The link is in your ticket email" : event.address} />
      {event.capacity !== null && event.spacesLeft !== null ? (
        <Fact icon={Users} title={`${event.spacesLeft} spaces left`} detail={`${event.capacity} spaces in total`} />
      ) : null}
    </div>
  );
}
