"use client";

import { CalendarPlus, Maximize2, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { Button } from "@/components/ui";
import { downloadCalendarFile } from "@/lib/calendar";

type Props = {
  code: string;
  eventTitle: string;
  startsAt: string | null;
  endsAt: string | null;
  venue: string;
  address: string;
  url: string;
  canScan: boolean;
};

/** Full-screen QR (white, as big as the screen allows) and add-to-calendar. The full-screen view is what gets scanned at the door. */
export function TicketActions({ code, eventTitle, startsAt, endsAt, venue, address, url, canScan }: Props) {
  const [full, setFull] = useState(false);
  return (
    <>
      <div className="flex flex-col gap-3">
        {canScan ? (
          <Button size="xl" fullWidth icon={<Maximize2 size={18} aria-hidden="true" />} onClick={() => setFull(true)}>
            Show full screen for scanning
          </Button>
        ) : null}
        {startsAt ? (
          <Button variant="secondary" size="lg" fullWidth icon={<CalendarPlus size={18} aria-hidden="true" />} onClick={() => downloadCalendarFile({ title: eventTitle, startsAt, endsAt, venue, address, url })}>
            Add to calendar
          </Button>
        ) : null}
      </div>
      {full ? (
        <div role="dialog" aria-modal="true" aria-label="Ticket QR code" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-white p-6">
          <QRCodeSVG value={code} level="M" fgColor="#0f1f1f" bgColor="#ffffff" className="h-auto w-full max-w-[min(90vw,70vh)]" style={{ width: "min(90vw, 70vh)", height: "min(90vw, 70vh)" }} title={`QR code for ticket ${code}`} />
          <div className="text-[24px] leading-[30px] font-semibold tracking-[0.06em] tabular-nums text-[#0f1f1f]">{code}</div>
          <Button variant="secondary" size="lg" icon={<X size={18} aria-hidden="true" />} onClick={() => setFull(false)} autoFocus>
            Close
          </Button>
        </div>
      ) : null}
    </>
  );
}
