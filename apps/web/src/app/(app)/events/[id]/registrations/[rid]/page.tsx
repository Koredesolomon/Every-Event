import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import type { RegistrationRow, RegistrationStatus } from "@everyevent/shared";
import { PageHeader } from "@/components/app/app-shell";
import { RegistrationActions } from "@/components/app/registration-actions";
import { Card, StatusPill } from "@/components/ui";
import { apiGet } from "@/lib/api";
import { can } from "@everyevent/shared";
import { requireUser } from "@/lib/session";
import { formatWhen, naira } from "@/lib/format";

export const metadata: Metadata = { title: "Registration" };

const pill = (s: RegistrationStatus) => (s === "confirmed" ? "confirmed" : s === "cancelled" ? "cancelled" : s === "payment_failed" ? "payment_failed" : "pending_transfer");

function Block({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className="flex flex-col">
      <h2 className="pb-1.5 font-sans text-label tracking-normal text-ink-muted uppercase">{title}</h2>
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 border-t border-line py-2.5 text-small">
          <span className="text-ink-muted">{k}</span>
          <span className="text-right font-semibold break-words">{v || "—"}</span>
        </div>
      ))}
    </section>
  );
}

async function Detail({ params }: { params: Promise<{ id: string; rid: string }> }) {
  const { id, rid } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(rid)) notFound();
  const [r, user] = await Promise.all([apiGet<RegistrationRow & { eventId: string; eventTitle: string }>(`/registrations/${rid}`), requireUser()]);
  const role = user.organisation?.role;
  if (!r || r.eventId !== id) notFound();
  const first = r.name.split(/\s+/)[0] ?? r.name;

  return (
    <>
      <Link href={`/events/${id}/registrations`} className="flex min-h-11 items-center gap-1 self-start font-semibold">
        <ChevronLeft size={18} aria-hidden="true" />
        Registrations
      </Link>
      <PageHeader
        title={r.name}
        subtitle={`${r.email}${r.phone ? ` · ${r.phone}` : ""}`}
        action={
          <div className="flex items-center gap-2">
            <StatusPill status={pill(r.status)} />
            {r.groupSize > 1 ? <span className="text-small text-ink-muted">Group leader of {r.groupSize}</span> : null}
          </div>
        }
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="flex flex-col gap-6">
          <Block
            title="Answers"
            rows={[["Church", r.church], ["Zone", r.zone], ["District", r.district], ...Object.entries(r.answers).map(([k, v]) => [k, v] as [string, string])]}
          />
          <Block title="Ticket" rows={[["Type", r.ticketType], ["Ticket code", r.code], ["Check-in", r.checkedInAt ? `Checked in ${formatWhen(r.checkedInAt)}` : "Not checked in yet"]]} />
          {r.amountKobo > 0 ? (
            <Block
              title="Payment"
              rows={[["Amount", naira(r.amountKobo)], ["Method", "Bank transfer"], ["Reference", r.reference ?? ""], ["Status", r.status === "confirmed" ? "Paid" : r.status === "cancelled" ? "Cancelled" : "Waiting for payment"]]}
            />
          ) : null}
          <Block title="Registered" rows={[["When", formatWhen(r.registeredAt)]]} />
        </Card>
        <div className="flex flex-col gap-4">
          {can(role, "payments.manage") || can(role, "registrations.write") ? (
            <RegistrationActions id={r.id} status={r.status} checkedIn={Boolean(r.checkedInAt)} firstName={first} canPay={can(role, "payments.manage")} canManage={can(role, "registrations.write")} />
          ) : null}
        </div>
      </div>
    </>
  );
}

export default function RegistrationDetailPage(props: PageProps<"/events/[id]/registrations/[rid]">) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
      <Detail params={props.params} />
    </Suspense>
  );
}
