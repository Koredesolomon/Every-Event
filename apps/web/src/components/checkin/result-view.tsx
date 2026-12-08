"use client";

import { Check, Clock, X, Ban } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { CheckInTicket } from "@everyevent/shared";
import type { ScanResult } from "@/lib/checkin-data";
import { formatTime } from "@/lib/format";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-t border-line py-2.5 text-small">
      <span className="text-ink-muted">{label}</span>
      <span className="text-right font-semibold">{children}</span>
    </div>
  );
}

function Details({ ticket, scannedBy }: { ticket: CheckInTicket; scannedBy?: string }) {
  return (
    <div className="flex flex-col px-6 pt-4">
      <div className="pb-1.5 text-label text-ink-muted">ATTENDEE DETAILS</div>
      {scannedBy ? <Row label="Scanned by">{scannedBy}</Row> : null}
      <Row label="Ticket">{ticket.type}</Row>
      <Row label="Ticket code">
        <span className="tracking-[0.04em] tabular-nums">{ticket.code}</span>
      </Row>
      {ticket.church ? <Row label="Church">{ticket.church}</Row> : null}
      {ticket.zone ? <Row label="Zone and district">{ticket.zone}</Row> : null}
      {ticket.phone ? <Row label="Phone">{ticket.phone}</Row> : null}
      {ticket.email ? <Row label="Email">{ticket.email}</Row> : null}
      {ticket.extras.map((x) => (
        <Row key={x.label} label={x.label}>
          {x.value}
        </Row>
      ))}
      {ticket.payment ? (
        <Row label="Payment">
          {ticket.payment === "Paid" ? (
            <span className="inline-flex items-center gap-1 text-checked-in">
              <Check size={16} strokeWidth={2.5} aria-hidden="true" />
              Paid
            </span>
          ) : (
            ticket.payment
          )}
        </Row>
      ) : null}
      {ticket.group ? <Row label="Group">{ticket.group}</Row> : null}
    </div>
  );
}

type Props = { result: ScanResult; checkedInCount: number; total: number; onDone: () => void };

/**
 * What a scan means, in big plain words. Green: let them in. Amber: already used. Red: stop.
 * Red screens fill the phone and dismiss with a tap anywhere, so a busy gate can move fast.
 */
export function ResultView({ result, checkedInCount, total, onDone }: Props) {
  if (result.kind === "valid" || result.kind === "already") {
    const ok = result.kind === "valid";
    return (
      <div className="fixed inset-0 z-30 flex flex-col overflow-y-auto bg-surface-100 text-ink" role="alert">
        <div className={cn("flex flex-col gap-3 px-6 pt-5 pb-6", ok ? "bg-checked-in text-white" : "bg-[#eeb155] text-ink")}>
          <div className="flex items-center gap-4">
            <span
              className={cn(
                "flex size-[72px] shrink-0 items-center justify-center rounded-full",
                ok ? "bg-white text-checked-in" : "bg-[#301d00] text-[#eeb155]",
              )}
            >
              {ok ? <Check size={44} strokeWidth={2.5} aria-hidden="true" /> : <Clock size={44} strokeWidth={2} aria-hidden="true" />}
            </span>
            <div>
              <div className={cn("font-display tracking-[-0.01em]", ok ? "text-[40px] leading-[44px]" : "text-[32px] leading-9")}>
                {ok ? "Checked in" : "Already checked in"}
              </div>
              {!ok ? <div className="text-[20px] leading-[26px] font-semibold tabular-nums">at {formatTime(result.at)}</div> : null}
              <div className="text-[24px] leading-[30px] font-semibold">{result.ticket.name}</div>
            </div>
          </div>
        </div>
        <Details ticket={result.ticket} scannedBy={ok ? undefined : result.by} />
        <div className="mt-auto px-6 py-3 text-center font-semibold tabular-nums">
          {ok ? `${checkedInCount.toLocaleString("en-NG")} of ${total.toLocaleString("en-NG")} checked in` : "A ticket can be used once"}
        </div>
        <div className="px-6 pb-6">
          <Button size="xl" fullWidth className="min-h-14" onClick={onDone} autoFocus>
            Done, keep scanning
          </Button>
        </div>
      </div>
    );
  }

  const copy =
    result.kind === "cancelled"
      ? { title: "Ticket cancelled", line: "This ticket was cancelled", detail: `${result.ticket.name} · ${result.ticket.type}`, extra: "Send them to the help desk if they think this is wrong.", Icon: Ban }
      : result.kind === "unpaid"
        ? { title: "Not paid yet", line: "This ticket has not been paid for", detail: `${result.ticket.name} · ${result.ticket.type}`, extra: "Send them to the help desk to sort out their payment.", Icon: X }
        : { title: "Not on this list", line: "This ticket is not on this event's list", detail: result.code, extra: "It may be for a different event. Try again, or search by name.", Icon: X };

  return (
    <button
      type="button"
      onClick={onDone}
      role="alert"
      autoFocus
      className="fixed inset-0 z-30 flex flex-col bg-error p-6 text-left text-white"
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <span className="flex size-[120px] items-center justify-center rounded-full bg-white text-error">
          <copy.Icon size={72} strokeWidth={2.5} aria-hidden="true" />
        </span>
        <div className="font-display text-[40px] leading-[44px] tracking-[-0.01em]">{copy.title}</div>
        <div className="flex flex-col gap-2">
          <div className="text-[24px] leading-[30px] font-semibold">{copy.line}</div>
          <div className="text-[18px] leading-6">{copy.detail}</div>
          {copy.extra ? <div>{copy.extra}</div> : null}
        </div>
      </div>
      <div className="flex flex-col gap-1 pb-2 text-center">
        <div className="text-[18px] leading-6 font-semibold">Nobody was checked in</div>
        <div className="text-small">Tap anywhere to keep scanning</div>
      </div>
    </button>
  );
}
