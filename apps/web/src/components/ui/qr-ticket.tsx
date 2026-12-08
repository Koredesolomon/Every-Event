"use client";

import { QRCodeSVG } from "qrcode.react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Pill } from "./pill";

type QrTicketProps = {
  eventTitle: string;
  /** Pre-formatted, for example "Fri 20 Nov 2026, 6:00 PM WAT". */
  when: string;
  /** What the QR encodes: the ticket's secret token, never personal data. */
  qrValue: string;
  /** The printed public code, for manual search when a QR will not scan. */
  code: string;
  holder: string;
  ticketType: string;
  /** Leave out for free events: they show a "Free" pill, never ₦0. */
  price?: string;
  footer?: ReactNode;
  className?: string;
};

/**
 * The one object attendees show at the door: high contrast, code printed below.
 * Ticket motif: 16px radius, side notches, dotted perforation, lime stub.
 */
export function QrTicket({
  eventTitle,
  when,
  qrValue,
  code,
  holder,
  ticketType,
  price,
  footer,
  className,
}: QrTicketProps) {
  return (
    <div className={cn("relative w-full rounded-lg sm:w-[340px] border border-line bg-card", className)}>
      <div className="flex flex-col gap-1 p-4">
        {price ? <Pill tone="neutral" className="self-start">{price}</Pill> : <Pill tone="free" className="self-start">Free</Pill>}
        <h3 className="mt-1 font-display text-h2">{eventTitle}</h3>
        <p className="text-small text-ink-muted">{when}</p>
      </div>

      <div className="relative mx-4 border-t-2 border-dotted border-line">
        <span
          aria-hidden="true"
          className="absolute -top-3 -left-[26px] size-6 rounded-full border border-line bg-surface-100 [clip-path:inset(0_0_0_50%)]"
        />
        <span
          aria-hidden="true"
          className="absolute -top-3 -right-[26px] size-6 rounded-full border border-line bg-surface-100 [clip-path:inset(0_50%_0_0)]"
        />
      </div>

      <div className="flex flex-col items-center gap-3 p-5">
        {/* The QR stays black on white in both themes so it always scans. */}
        <div className="rounded-md bg-white p-3">
          <QRCodeSVG value={qrValue} size={140} level="M" fgColor="#0f1f1f" bgColor="#ffffff" title={`QR code for ticket ${code}`} />
        </div>
        <p className="text-center text-small text-ink-muted">
          {holder} · {ticketType}
        </p>
      </div>

      <div className="flex items-center justify-between rounded-b-[15px] bg-lime-soft p-4">
        <span className="text-small text-ink-muted">Ticket code</span>
        <span className="font-semibold tracking-[0.04em] tabular-nums">{code}</span>
      </div>
      {footer}
    </div>
  );
}
