import { CalendarPlus, ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { can } from "@everyevent/shared";
import { PageHeader } from "@/components/app/app-shell";
import { ButtonLink, Card, EmptyState, Pill, StatCard } from "@/components/ui";
import { getEvents } from "@/lib/api";
import { formatDay, naira, priceRange } from "@/lib/format";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard" };

const intro = "Here is how your events are doing.";

function SectionHead({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <h2 className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">{title}</h2>
      {href ? (
        <Link href={href} className="flex min-h-11 items-center text-small font-semibold">
          {linkLabel}
        </Link>
      ) : null}
    </div>
  );
}

function FirstRun() {
  return (
    <>
      <PageHeader title="Welcome to EveryEvent" subtitle="Nothing here yet. Your first event starts below." />
      <Card className="flex flex-col items-center gap-6 p-6 py-8 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-teal-soft text-teal">
          <CalendarPlus size={30} strokeWidth={1.5} aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-2">
          <h2 className="text-h2">Create your first event</h2>
          <p className="text-ink-muted">
            It takes about 15 minutes. Choose how people will join. You can&apos;t change this after the first person registers.
          </p>
        </div>
        <div className="grid w-full grid-cols-1 gap-4 text-left md:grid-cols-2 md:gap-6">
          {[
            { type: "free", pill: <Pill tone="free">Free</Pill>, title: "A free event", text: "No price and no payment step. People register and get a QR ticket." },
            { type: "paid", pill: <Pill tone="neutral">Paid</Pill>, title: "A paid event", text: "Set ticket prices. People pay once, by Paystack or bank transfer." },
          ].map((o) => (
            <Link
              key={o.type}
              href={`/events/new?type=${o.type}`}
              className="flex flex-col gap-3 rounded-md border border-line bg-card p-5 text-ink no-underline transition-shadow hover:text-ink hover:shadow-[0_8px_20px_rgba(15,31,31,0.08)] md:p-6"
            >
              <div className="flex items-center justify-between">
                {o.pill}
                <ChevronRight size={22} strokeWidth={1.5} aria-hidden="true" className="text-teal" />
              </div>
              <div className="font-display text-h2">{o.title}</div>
              <div className="text-small text-ink-muted">{o.text}</div>
            </Link>
          ))}
        </div>
      </Card>
    </>
  );
}

async function Content() {
  const user = await requireUser();
  // Check-in staff have one job, so they land on it.
  if (user.organisation?.role === "checkin" || user.organisation?.role === "staff") redirect("/check-in");
  const events = await getEvents();
  if (events.length === 0) {
    return can(user.organisation?.role, "events.write") ? (
      <FirstRun />
    ) : (
      <>
        <PageHeader title="Dashboard" subtitle={`Welcome, ${user.name.split(/\s+/)[0]}.`} />
        <EmptyState title="No events yet">When an owner or admin creates an event, it appears here.</EmptyState>
      </>
    );
  }

  const live = events.filter((e) => e.status === "published" || e.status === "paused");
  const upcoming = live.filter((e) => !e.startsAt || new Date(e.startsAt) >= new Date()).sort((a, b) => (a.startsAt ?? "").localeCompare(b.startsAt ?? ""));
  const next = upcoming[0];
  const registered = events.reduce((n, e) => n + e.registered, 0);
  const pending = events.reduce((n, e) => n + e.pending, 0);
  const money = events.reduce((n, e) => n + e.moneyKobo, 0);
  const drafts = events.filter((e) => e.status === "draft");

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={`Welcome back, ${user.name.split(/\s+/)[0]}. ${intro}`}
        action={
          can(user.organisation?.role, "events.write") ? (
            <ButtonLink href="/events/new" size="lg" icon={<Plus size={20} strokeWidth={1.5} aria-hidden="true" />}>
              Create event
            </ButtonLink>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered, all events" value={registered} note={`across ${events.length} ${events.length === 1 ? "event" : "events"}`} />
        <StatCard
          label={next ? `Spaces left, ${next.title || "next event"}` : "Spaces left"}
          value={next?.capacity ? Math.max(0, next.capacity - next.registered) : "—"}
          note={next?.capacity ? `of ${next.capacity}` : "No upcoming event"}
        />
        <StatCard label="Money received" value={naira(money)} note="Paystack and bank transfer" />
        <StatCard label="Waiting for payment" value={pending} note="bank transfers to confirm" />
      </div>

      <section className="flex flex-col gap-3">
        <SectionHead title="Upcoming events" href="/events" linkLabel="All events" />
        {upcoming.length === 0 ? (
          <EmptyState title="No upcoming events">Publish a draft or create a new event.</EmptyState>
        ) : (
          <ul className="m-0 list-none p-0">
            {upcoming.slice(0, 4).map((e) => (
              <li key={e.id} className="border-t border-line">
                <Link href={`/events/${e.id}`} className="flex min-h-[72px] items-center gap-3 py-2.5 text-ink no-underline hover:text-ink">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{e.title}</div>
                    <div className="truncate text-small text-ink-muted">
                      {e.startsAt ? formatDay(e.startsAt) : "Date to be set"}
                      {e.venue ? ` · ${e.venue}` : ""}
                    </div>
                    <div className="text-small text-ink-muted">{priceRange(e.type, e.ticketTypes.map((t) => t.priceKobo))}</div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-[18px] leading-6 font-semibold">{e.registered}</div>
                    <div className="text-[13px] leading-[18px] text-ink-muted">of {e.capacity ?? "—"}</div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {drafts.length > 0 ? (
        <section className="flex flex-col gap-3">
          <SectionHead title="Drafts to finish" />
          <ul className="m-0 list-none p-0">
            {drafts.map((e) => (
              <li key={e.id} className="border-t border-line">
                <Link href={`/events/${e.id}/edit/details`} className="flex min-h-14 items-center justify-between gap-3 py-2 text-ink no-underline hover:text-ink">
                  <span className="truncate font-semibold">{e.title || "Untitled event"}</span>
                  <span className="shrink-0 text-small font-semibold text-teal">Continue</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="flex flex-col gap-3">
        <SectionHead title="Recent registrations" href="/registrations" linkLabel="See all" />
        {registered === 0 ? (
          <EmptyState title="No registrations yet">When people register, the latest ones appear here.</EmptyState>
        ) : (
          <p className="text-small text-ink-muted">{registered} people have registered. The full list is on the Registrations screen.</p>
        )}
      </section>
    </>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading your dashboard…</p>}>
      <Content />
    </Suspense>
  );
}
