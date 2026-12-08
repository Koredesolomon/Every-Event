import { ChevronRight, Download, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { RegistrationsPage, RegistrationStatus } from "@everyevent/shared";
import { PageHeader } from "@/components/app/app-shell";
import { EventTabs } from "@/components/app/event-tabs";
import { ButtonLink, CellPrimary, DataHead, DataRow, DataTable, EmptyState, StatusPill, Tabs } from "@/components/ui";
import { apiGet } from "@/lib/api";

export const metadata: Metadata = { title: "Registrations" };

const pill = (s: RegistrationStatus) => (s === "confirmed" ? "confirmed" : s === "cancelled" ? "cancelled" : s === "payment_failed" ? "payment_failed" : "pending_transfer");
const columns = "2.2fr 1.4fr 1fr 1fr 1.3fr 0.9fr 24px";
const shortDate = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" }).format(new Date(iso));

async function List({ id, q, status, page }: { id: string; q: string; status: string; page: number }) {
  const query = new URLSearchParams({ ...(q ? { q } : {}), ...(status ? { status } : {}), page: String(page) });
  const data = await apiGet<RegistrationsPage>(`/events/${id}/registrations?${query}`);
  if (!data) return <EmptyState title="We could not load registrations">Try again in a moment.</EmptyState>;
  const filterHref = (s: string) => `/events/${id}/registrations${s || q ? `?${new URLSearchParams({ ...(s ? { status: s } : {}), ...(q ? { q } : {}) })}` : ""}`;
  const total = status === "confirmed" ? data.counts.confirmed : status === "pending" ? data.counts.pending : status === "cancelled" ? data.counts.cancelled : data.counts.all;
  const from = total === 0 ? 0 : (data.page - 1) * data.pageSize + 1;
  const to = Math.min(total, data.page * data.pageSize);
  const pageHref = (p: number) => `/events/${id}/registrations?${new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <form action={`/events/${id}/registrations`} role="search" className="relative w-full md:w-80">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <Search size={20} strokeWidth={1.5} aria-hidden="true" className="absolute top-3 left-3 text-ink-muted" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            aria-label="Search registrations"
            placeholder="Name, email, phone, church or code"
            className="box-border min-h-11 w-full rounded-sm border border-line-strong bg-field pr-3 pl-10 text-body"
          />
        </form>
        <ButtonLink href={`/api/events/${id}/registrations/export`} variant="secondary" icon={<Download size={18} aria-hidden="true" />}>
          Export CSV
        </ButtonLink>
      </div>
      <Tabs
        label="Status filters"
        items={[
          { href: filterHref(""), label: `All ${data.counts.all}`, current: !status },
          { href: filterHref("confirmed"), label: `Confirmed ${data.counts.confirmed}`, current: status === "confirmed" },
          { href: filterHref("pending"), label: `Waiting for payment ${data.counts.pending}`, current: status === "pending" },
          { href: filterHref("cancelled"), label: `Cancelled ${data.counts.cancelled}`, current: status === "cancelled" },
        ]}
      />
      {data.rows.length === 0 ? (
        <EmptyState title={q || status ? "No one matches" : "No registrations yet"}>
          {q || status ? "Try a different search or filter." : "When people register, they appear here."}
        </EmptyState>
      ) : (
        <>
          <DataTable>
            <DataHead columns={columns}>
              <div>Name</div>
              <div>Church</div>
              <div>Zone</div>
              <div>Ticket</div>
              <div>Status</div>
              <div>Registered</div>
              <div />
            </DataHead>
            {data.rows.map((r) => (
              <Link key={r.id} href={`/events/${id}/registrations/${r.id}`} className="block text-ink no-underline hover:bg-surface-200 hover:text-ink">
                <DataRow columns={columns}>
                  <CellPrimary title={r.name} subtitle={r.groupSize > 1 ? `Group of ${r.groupSize} · ${r.email}` : r.email} />
                  <div className="truncate text-small md:text-body">{r.church || "—"}</div>
                  <div className="text-small md:text-body">{r.zone || "—"}</div>
                  <div className="text-small md:text-body">{r.ticketType}</div>
                  <div>
                    <StatusPill status={pill(r.status)} />
                  </div>
                  <div className="text-small text-ink-muted md:text-body">{shortDate(r.registeredAt)}</div>
                  <ChevronRight size={20} strokeWidth={1.5} aria-hidden="true" className="hidden text-ink-muted md:block" />
                </DataRow>
              </Link>
            ))}
          </DataTable>
          <div className="flex items-center justify-between gap-3 text-small text-ink-muted tabular-nums">
            <span>
              Showing {from} to {to} of {total}
            </span>
            <span className="flex gap-2">
              {data.page > 1 ? (
                <ButtonLink href={pageHref(data.page - 1)} variant="secondary">
                  Previous
                </ButtonLink>
              ) : null}
              {to < total ? (
                <ButtonLink href={pageHref(data.page + 1)} variant="secondary">
                  Next
                </ButtonLink>
              ) : null}
            </span>
          </div>
        </>
      )}
    </>
  );
}

async function Screen({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
  const head = await apiGet<RegistrationsPage>(`/events/${id}/registrations?page=1`);
  return (
    <>
      <PageHeader title="Registrations" subtitle={head ? `${head.eventTitle} · ${head.counts.all} registered` : undefined} />
      <EventTabs id={id} current="registrations" />
      <List id={id} q={one(sp.q)} status={one(sp.status)} page={Number.parseInt(one(sp.page) || "1", 10) || 1} />
    </>
  );
}

export default function RegistrationsPage(props: PageProps<"/events/[id]/registrations">) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading registrations…</p>}>
      <Screen params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
