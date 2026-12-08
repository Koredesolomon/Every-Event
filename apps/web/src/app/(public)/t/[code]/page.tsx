import { Check, CircleOff, Clock } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import type { TicketView } from "@everyevent/shared";
import { BrandScope, PoweredBy } from "@/components/public/public-frame";
import { TicketActions } from "@/components/public/ticket-view";
import { Alert, ButtonLink, Pill } from "@/components/ui";
import { QrTicket } from "@/components/ui/qr-ticket";
import { brandOf } from "@/lib/brand";
import { formatDay, formatTime, naira } from "@/lib/format";
import { getTicket } from "@/lib/public-api";

export const metadata: Metadata = { title: "Your ticket", robots: { index: false } };

function StatusBanner({ t }: { t: TicketView }) {
  if (t.status === "valid") {
    return (
      <Pill tone="success" icon={<Check size={14} aria-hidden="true" />} className="self-start">
        Valid
      </Pill>
    );
  }
  if (t.status === "used") {
    return (
      <Alert tone="warning" title={`Already checked in${t.checkedInAt ? ` at ${formatTime(t.checkedInAt)}` : ""}`}>
        This ticket has been used, so it can&apos;t be used to get in again.
      </Alert>
    );
  }
  if (t.status === "pending") {
    return (
      <Alert tone="warning" title="Waiting for payment">
        Your ticket is issued once the church confirms your bank transfer
        {t.reference ? `. Your reference is ${t.reference}` : ""}
        {t.amountKobo ? ` and the amount is ${naira(t.amountKobo)}` : ""}.
      </Alert>
    );
  }
  return (
    <Alert tone="error" title="This ticket was cancelled">
      Ask {t.event.hostedBy || "the organiser"} if you think this is a mistake.
    </Alert>
  );
}

async function Ticket({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const t = await getTicket(code);
  const brand = brandOf(t.branding, t.ticketDesign.colour);
  const when = t.event.startsAt ? `${formatDay(t.event.startsAt)}, ${formatTime(t.event.startsAt)} WAT` : "Date to be confirmed";
  const place = t.event.online ? "Online" : [t.event.venue, t.event.address].filter(Boolean).join(", ");
  const url = `/e/${t.event.orgSlug}/${t.event.slug}`;
  const scannable = t.status === "valid";

  return (
    <BrandScope brand={brand}>
      <main id="main" className="flex flex-1 flex-col items-center gap-6 px-page py-8">
        <div className="flex w-full flex-col gap-4 sm:w-[340px]">
          <StatusBanner t={t} />
          {scannable ? (
            <QrTicket eventTitle={t.event.title} when={when} qrValue={t.code} code={t.code} holder={t.holder} ticketType={t.type} price={t.amountKobo ? naira(t.amountKobo) : undefined} className="sm:w-full" />
          ) : (
            <div className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4">
              <div className="flex items-center gap-2 text-ink-muted">
                {t.status === "pending" ? <Clock size={20} aria-hidden="true" /> : <CircleOff size={20} aria-hidden="true" />}
                <span className="text-small">{t.status === "pending" ? "No QR code yet" : t.status === "used" ? "Already used" : "Cancelled"}</span>
              </div>
              <h1 className="font-display text-h2">{t.event.title}</h1>
              <p className="text-small text-ink-muted">{when}</p>
            </div>
          )}
          <dl className="m-0 flex flex-col text-small">
            {[
              ["Ticket holder", t.holder],
              ["Ticket type", t.type],
              ["Where", place || "To be confirmed"],
              ...(t.ticketDesign.showChurch && t.church ? [["Church", t.church]] : []),
              ...(t.checkedInAt ? [["Checked in", formatTime(t.checkedInAt)]] : []),
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 border-t border-line py-2.5">
                <dt className="text-ink-muted">{label}</dt>
                <dd className="m-0 text-right font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          {scannable ? <p className="text-center text-small text-ink-muted">If the QR code won&apos;t scan, give them this code: <strong className="tracking-[0.04em] tabular-nums">{t.code}</strong></p> : null}
          <TicketActions
            code={t.code}
            eventTitle={t.event.title}
            startsAt={t.event.startsAt}
            endsAt={t.event.endsAt}
            venue={t.event.venue}
            address={t.event.address}
            url={url}
            canScan={scannable}
          />
          <ButtonLink href="/find-my-ticket" variant="text" fullWidth>
            Find another ticket
          </ButtonLink>
        </div>
        <PoweredBy />
      </main>
    </BrandScope>
  );
}

export default function TicketPage(props: PageProps<"/t/[code]">) {
  return (
    <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
      <Ticket params={props.params} />
    </Suspense>
  );
}
