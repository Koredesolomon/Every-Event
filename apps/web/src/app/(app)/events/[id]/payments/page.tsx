import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { PaymentsDto, RegistrationStatus } from "@everyevent/shared";
import { PageHeader } from "@/components/app/app-shell";
import { EventTabs } from "@/components/app/event-tabs";
import { WaitingTransfers } from "@/components/app/waiting-transfers";
import { Alert, CellPrimary, DataHead, DataRow, DataTable, EmptyState, StatCard, StatusPill, Tabs } from "@/components/ui";
import { apiGet } from "@/lib/api";
import { formatWhen, naira } from "@/lib/format";

export const metadata: Metadata = { title: "Payments" };

const pill = (s: RegistrationStatus) => (s === "confirmed" ? "confirmed" : s === "cancelled" ? "cancelled" : s === "payment_failed" ? "payment_failed" : "pending_transfer");
const label = (s: RegistrationStatus) => (s === "confirmed" ? "Paid" : s === "cancelled" ? "Cancelled" : s === "payment_failed" ? "Not received" : "Pending");
const columns = "2fr 1fr 1.2fr 1.4fr 1fr 1.2fr";

async function Screen({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ status?: string }> }) {
  const [{ id }, { status }] = await Promise.all([params, searchParams]);
  const data = await apiGet<PaymentsDto>(`/events/${id}/payments${status ? `?status=${encodeURIComponent(status)}` : ""}`);
  if (!data) return <Alert tone="error" title="We could not load payments" />;
  const { summary: s, counts } = data;
  const href = (v: string) => `/events/${id}/payments${v ? `?status=${v}` : ""}`;

  return (
    <>
      <PageHeader title="Payments" subtitle="Only owners and admins can see this page." />
      <EventTabs id={id} current="payments" />

      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Collected" value={naira(s.collectedKobo)} note={`${s.collectedCount} paid ${s.collectedCount === 1 ? "ticket" : "tickets"}`} />
        <StatCard label="Pending" value={naira(s.pendingKobo)} note={`${s.pendingCount} bank ${s.pendingCount === 1 ? "transfer" : "transfers"}`} />
        <StatCard label="Cancelled" value={naira(s.cancelledKobo)} note={`${s.cancelledCount} cancelled. Refund these yourself.`} />
      </div>

      <section className="flex flex-col gap-3" aria-labelledby="waiting">
        <div>
          <h2 id="waiting" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
            Bank transfers waiting for you ({data.waiting.length})
          </h2>
          <p className="text-small text-ink-muted">Check your bank app, then confirm. The ticket is issued when you do.</p>
        </div>
        {data.waiting.length === 0 ? <EmptyState title="Nothing waiting">New bank transfers show up here.</EmptyState> : <WaitingTransfers rows={data.waiting} eventId={id} />}
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="all">
        <h2 id="all" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
          All payments
        </h2>
        <Tabs
          label="Payment filters"
          items={[
            { href: href(""), label: `All ${counts.all}`, current: !status },
            { href: href("paid"), label: `Paid ${counts.paid}`, current: status === "paid" },
            { href: href("pending"), label: `Pending ${counts.pending}`, current: status === "pending" },
            { href: href("failed"), label: `Not received ${counts.failed}`, current: status === "failed" },
            { href: href("cancelled"), label: `Cancelled ${counts.cancelled}`, current: status === "cancelled" },
          ]}
        />
        {data.all.length === 0 ? (
          <EmptyState title="No payments here">Payments appear when people register for a paid ticket.</EmptyState>
        ) : (
          <DataTable>
            <DataHead columns={columns}>
              <div>Person</div>
              <div>Ticket</div>
              <div>Method</div>
              <div>Reference</div>
              <div>Amount</div>
              <div>Status</div>
            </DataHead>
            {data.all.map((p) => (
              <Link key={p.id} href={`/events/${id}/registrations/${p.id}`} className="block text-ink no-underline hover:bg-surface-200 hover:text-ink">
                <DataRow columns={columns}>
                  <CellPrimary title={p.name} subtitle={formatWhen(p.registeredAt)} />
                  <div className="text-small md:text-body">{p.ticketType}</div>
                  <div className="text-small md:text-body">Bank transfer</div>
                  <div className="truncate text-small tabular-nums md:text-body">{p.reference ?? "—"}</div>
                  <div className="font-semibold tabular-nums">{naira(p.amountKobo)}</div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={pill(p.status)} />
                    <span className="sr-only">{label(p.status)}</span>
                  </div>
                </DataRow>
              </Link>
            ))}
          </DataTable>
        )}
      </section>
    </>
  );
}

export default function EventPaymentsPage(props: PageProps<"/events/[id]/payments">) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading payments…</p>}>
      <Screen params={props.params} searchParams={props.searchParams as Promise<{ status?: string }>} />
    </Suspense>
  );
}
