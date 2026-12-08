import { CalendarPlus, ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { can } from "@everyevent/shared";
import { requireUser } from "@/lib/session";
import type { EventDto } from "@everyevent/shared";
import { PageHeader } from "@/components/app/app-shell";
import { EventStatusPill } from "@/components/app/event-status";
import { ButtonLink, CellPrimary, DataHead, DataRow, DataTable, EmptyState, Tabs } from "@/components/ui";
import { getEvents } from "@/lib/api";
import { formatDay, priceRange } from "@/lib/format";

export const metadata: Metadata = { title: "Events" };

const tabs = [
  { key: "all", label: "All", match: () => true },
  { key: "upcoming", label: "Upcoming", match: (e: EventDto) => e.status === "published" || e.status === "paused" },
  { key: "drafts", label: "Drafts", match: (e: EventDto) => e.status === "draft" },
  { key: "past", label: "Past", match: (e: EventDto) => e.status === "ended" || e.status === "cancelled" },
] as const;

const columns = "2.4fr 1.4fr 1.2fr 1fr 24px";

const href = (e: EventDto) => (e.status === "draft" ? `/events/${e.id}/edit/details` : `/events/${e.id}`);

async function List({ tab }: { tab?: string }) {
  const events = await getEvents();
  const active = tabs.find((t) => t.key === tab) ?? tabs[0];
  const shown = events.filter(active.match);

  if (events.length === 0) {
    return (
      <EmptyState
        title="No events yet"
        icon={<CalendarPlus size={28} aria-hidden="true" />}
        action={
          <ButtonLink href="/events/new" className="mt-2">
            Create your first event
          </ButtonLink>
        }
      >
        Events you create will show up here, newest first.
      </EmptyState>
    );
  }

  return (
    <>
      <Tabs
        label="Event filters"
        items={tabs.map((t) => ({
          href: t.key === "all" ? "/events" : `/events?tab=${t.key}`,
          label: `${t.label} ${events.filter(t.match).length}`,
          current: t.key === active.key,
        }))}
      />
      {shown.length === 0 ? (
        <EmptyState title="Nothing in this list">Try another tab.</EmptyState>
      ) : (
        <DataTable>
          <DataHead columns={columns}>
            <div>Event</div>
            <div>Status</div>
            <div>Type</div>
            <div>Registered</div>
            <div />
          </DataHead>
          {shown.map((e) => (
            <Link key={e.id} href={href(e)} className="block text-ink no-underline hover:bg-surface-200 hover:text-ink">
              <DataRow columns={columns}>
                <CellPrimary
                  title={e.title || "Untitled event"}
                  subtitle={e.startsAt ? `${formatDay(e.startsAt)}${e.venue ? ` · ${e.venue}` : e.online ? " · Online" : ""}` : "Date to be set"}
                />
                <div>
                  <EventStatusPill status={e.status} />
                </div>
                <div className="text-small md:text-body">{priceRange(e.type, e.ticketTypes.map((t) => t.priceKobo))}</div>
                <div className="tabular-nums">
                  <span className="font-semibold">{e.registered}</span> <span className="text-ink-muted">of {e.capacity ?? "—"}</span>
                </div>
                <ChevronRight size={20} strokeWidth={1.5} aria-hidden="true" className="hidden text-ink-muted md:block" />
              </DataRow>
            </Link>
          ))}
        </DataTable>
      )}
    </>
  );
}

async function CreateButton() {
  const user = await requireUser();
  if (!can(user.organisation?.role, "events.write")) return null;
  return (
    <ButtonLink href="/events/new" size="lg" icon={<Plus size={20} strokeWidth={1.5} aria-hidden="true" />}>
      Create event
    </ButtonLink>
  );
}

export default function EventsPage(props: PageProps<"/events">) {
  return (
    <>
      <PageHeader
        title="Events"
        subtitle="Everything you have created, newest first."
        action={
          <Suspense fallback={null}>
            <CreateButton />
          </Suspense>
        }
      />
      <Suspense fallback={<p className="text-ink-muted">Loading your events…</p>}>
        <Tabbed searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function Tabbed({ searchParams }: { searchParams: PageProps<"/events">["searchParams"] }) {
  const { tab } = await searchParams;
  return <List tab={typeof tab === "string" ? tab : undefined} />;
}
