import { CalendarDays, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CopyLink, EventActions } from "@/components/app/event-actions";
import { PageHeader } from "@/components/app/app-shell";
import { EventStatusPill } from "@/components/app/event-status";
import { EventTabs } from "@/components/app/event-tabs";
import { Alert, Card, Pill, StatCard } from "@/components/ui";
import { getEvent } from "@/lib/api";
import { can } from "@everyevent/shared";
import { requireUser } from "@/lib/session";
import { formatDay, formatTime, naira, priceRange } from "@/lib/format";

export const metadata: Metadata = { title: "Event overview" };

async function Overview({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ published?: string }> }) {
  const [{ id }, { published }] = await Promise.all([params, searchParams]);
  const [e, user] = await Promise.all([getEvent(id), requireUser()]);
  const canEdit = can(user.organisation?.role, "events.write");
  const spacesLeft = e.capacity ? Math.max(0, e.capacity - e.registered) : null;
  const path = `/e/${e.orgSlug}/${e.slug}`;

  return (
    <>
      {published ? (
        <Alert tone="success" title="Your event is live">
          Share the link below. People can register straight away.
        </Alert>
      ) : null}
      <PageHeader
        title={e.title || "Untitled event"}
        subtitle={
          <span className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
            {e.startsAt ? (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={16} aria-hidden="true" />
                {formatDay(e.startsAt)}, {formatTime(e.startsAt)} WAT
              </span>
            ) : null}
            {e.venue || e.online ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={16} aria-hidden="true" />
                {e.online ? "Online" : e.venue}
              </span>
            ) : null}
          </span>
        }
        action={canEdit ? <EventActions id={e.id} status={e.status} /> : undefined}
      />

      <EventTabs id={e.id} current="" />

      <div className="flex flex-wrap items-center gap-3">
        <EventStatusPill status={e.status} />
        <Pill tone={e.type === "free" ? "free" : "neutral"}>{e.type === "free" ? "Free" : "Paid"}</Pill>
        {spacesLeft !== null ? <span className="text-small text-ink-muted">{spacesLeft} spaces left of {e.capacity}</span> : null}
      </div>

      {e.status === "draft" ? (
        <Alert tone="info" title="This event is still a draft">
          Finish the steps and publish it so people can register.
        </Alert>
      ) : (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <span className="min-w-0 truncate text-small" title={path}>
            {path}
          </span>
          <CopyLink path={path} />
        </Card>
      )}

      {e.pending > 0 ? (
        <Alert tone="warning" title={`${e.pending} bank ${e.pending === 1 ? "transfer is" : "transfers are"} waiting`}>
          Their tickets are issued once you confirm payment.
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered" value={e.registered} note={e.capacity ? `of ${e.capacity} spaces` : undefined} />
        <StatCard label="Confirmed tickets" value={e.confirmed} note={e.type === "paid" ? "paid and issued" : "issued"} />
        <StatCard label="Waiting for payment" value={e.pending} note="bank transfers" />
        <StatCard label="Money received" value={naira(e.moneyKobo)} note={e.type === "paid" ? priceRange("paid", e.ticketTypes.map((t) => t.priceKobo)) : "Free event"} />
      </div>

      {e.type === "paid" && e.ticketTypes.length > 0 ? (
        <section className="flex flex-col gap-3" aria-labelledby="by-type">
          <h2 id="by-type" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
            By ticket type
          </h2>
          <ul className="m-0 list-none p-0">
            {e.ticketTypes.map((t) => (
              <li key={t.id} className="flex min-h-14 items-center justify-between gap-3 border-t border-line py-2">
                <span className="font-semibold">
                  {t.name} <span className="font-normal text-ink-muted">{naira(t.priceKobo)}</span>
                </span>
                <span className="tabular-nums">
                  {t.registered} <span className="text-ink-muted">of {t.limit ?? "any"}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

export default function EventOverviewPage(props: PageProps<"/events/[id]">) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading the event…</p>}>
      <Overview params={props.params} searchParams={props.searchParams as Promise<{ published?: string }>} />
    </Suspense>
  );
}
