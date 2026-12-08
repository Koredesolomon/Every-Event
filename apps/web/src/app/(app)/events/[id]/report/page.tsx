import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { EventReport } from "@everyevent/shared";
import { PageHeader } from "@/components/app/app-shell";
import { EventTabs } from "@/components/app/event-tabs";
import { BarRow, TimelineChart } from "@/components/app/report-parts";
import { ButtonLink, EmptyState, StatCard } from "@/components/ui";
import { apiGet } from "@/lib/api";
import { formatDay } from "@/lib/format";

export const metadata: Metadata = { title: "Attendance report" };

const heading = "font-sans text-[20px] leading-[26px] font-semibold tracking-normal";

async function Screen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await apiGet<EventReport>(`/events/${id}/report`);
  if (!r) return <EmptyState title="We could not load the report">Try again in a moment.</EmptyState>;
  const pct = r.confirmed ? Math.round((r.checkedIn / r.confirmed) * 100) : 0;

  return (
    <>
      <PageHeader
        title="Attendance report"
        subtitle={`${r.event.title}${r.event.startsAt ? ` · ${formatDay(r.event.startsAt)}` : ""}`}
        action={
          <ButtonLink href={`/api/events/${id}/exports/attendance`} variant="secondary" icon={<Download size={18} aria-hidden="true" />}>
            Export CSV
          </ButtonLink>
        }
      />
      <EventTabs id={id} current="report" />

      {r.confirmed === 0 ? (
        <EmptyState title="Nothing to report yet">The report fills in as people register and are checked in.</EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Confirmed tickets" value={r.confirmed} note="issued" />
            <StatCard label="Checked in" value={r.checkedIn} note={`${pct}% of confirmed`} />
            <StatCard label="No-shows" value={r.noShows} note="confirmed, but did not come" />
            <StatCard label="Waiting for payment" value={r.waiting} note={r.waiting === 0 ? "all bank transfers resolved" : "bank transfers still open"} />
          </div>

          <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
            <section aria-labelledby="by-type" className="flex flex-col gap-2">
              <h2 id="by-type" className={heading}>
                By ticket type
              </h2>
              {r.byTicket.map((t) => (
                <BarRow key={t.name} label={t.name} value={t.came} of={t.confirmed} />
              ))}
            </section>

            <section aria-labelledby="when" className="flex flex-col gap-2">
              <h2 id="when" className={heading}>
                When people checked in
              </h2>
              {r.timeline.length === 0 ? <p className="text-small text-ink-muted">No one has been checked in yet.</p> : <TimelineChart points={r.timeline} />}
            </section>
          </div>

          <section aria-labelledby="where" className="flex flex-col gap-2">
            <h2 id="where" className={heading}>
              Where everyone came from
            </h2>
            <p className="text-small text-ink-muted">By zone. Confirmed tickets and who checked in.</p>
            <div className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
              {r.byZone.map((z) => (
                <BarRow key={z.name} label={z.name} value={z.came} of={z.confirmed} />
              ))}
            </div>
            <Link href={`/events/${id}/report/where`} className="flex min-h-11 items-center self-start font-semibold">
              See districts, zones and churches
            </Link>
          </section>
        </>
      )}
    </>
  );
}

export default function ReportPage(props: PageProps<"/events/[id]/report">) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading the report…</p>}>
      <Screen params={props.params} />
    </Suspense>
  );
}
