import { ChevronRight, Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { CheckInEventDto } from "@everyevent/shared";
import { CheckInBar, CheckInPage } from "@/components/checkin/screen";
import { EventDownloadBadge } from "@/components/checkin/event-download-badge";
import { EmptyState, Pill } from "@/components/ui";
import { apiGet } from "@/lib/api";
import { formatDay, formatTime } from "@/lib/format";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Check-in" };

const isToday = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date(iso)) === new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date()) : false;

async function Events() {
  const [user, events] = await Promise.all([requireUser(), apiGet<CheckInEventDto[]>("/checkin/events")]);
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-h1">Choose an event</h1>
        <p className="text-small text-ink-muted">{`You're signed in as ${user.name.split(/\s+/)[0]}. These are the events you can check in.`}</p>
      </div>
      {!events || events.length === 0 ? (
        <EmptyState title="No events to check in">Published events appear here.</EmptyState>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/check-in/${e.id}`} className="flex min-h-[88px] items-center gap-3 rounded-md border border-line bg-card p-4 text-ink no-underline hover:text-ink">
                <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  {isToday(e.startsAt) ? <Pill tone="accent">Today</Pill> : null}
                  <span className="font-display text-h3">{e.title}</span>
                  <span className="text-small text-ink-muted">
                    {e.startsAt ? `${formatDay(e.startsAt)}, ${formatTime(e.startsAt)}` : "Date to be set"}
                    {e.venue ? ` · ${e.venue}` : ""}
                  </span>
                  <EventDownloadBadge eventId={e.id} />
                </span>
                <ChevronRight size={22} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-teal" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function CheckInEventPicker() {
  return (
    <CheckInPage>
      <CheckInBar title="Check-in" right={<span />} />
      <main id="main" className="flex flex-1 flex-col gap-6 px-6 pt-6">
        <Suspense fallback={<p className="text-ink-muted">Loading events…</p>}>
          <Events />
        </Suspense>
      </main>
      <p className="px-6 py-6 text-center text-small text-ink-muted">
        <Download size={14} aria-hidden="true" className="mr-1 inline" />
        Download the list for your event before you reach the venue.
      </p>
    </CheckInPage>
  );
}
