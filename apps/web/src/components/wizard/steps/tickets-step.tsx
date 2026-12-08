"use client";

import { useState } from "react";
import { readableOn, type ScanDetails } from "@everyevent/shared";
import { Alert, Toggle } from "@/components/ui";
import { StepFrame } from "../step-frame";
import { useWizard } from "../wizard-context";

const scanOptions: { key: keyof ScanDetails; label: string; text?: string }[] = [
  { key: "church", label: "Church, zone and district" },
  { key: "contact", label: "Phone and email", text: "Staff can see contact details. Turn off if phones are shared." },
  { key: "answers", label: "Answers to your own questions" },
  { key: "payment", label: "Payment status (Paid or Not paid)", text: "Never the amount." },
  { key: "group", label: "Group members" },
];

export function TicketsStep() {
  const { event } = useWizard();
  const eventColour = event?.branding.mode === "custom" ? event.branding.main : "#0f5c5c";
  const [override, setOverride] = useState(Boolean(event?.ticketDesign.colour));
  const [colour, setColour] = useState(event?.ticketDesign.colour ?? eventColour);
  const [showChurch, setShowChurch] = useState(event?.ticketDesign.showChurch ?? true);
  const [scan, setScan] = useState<ScanDetails>(event?.scanDetails ?? { church: true, contact: true, answers: true, payment: true, group: true });

  const shown = override ? colour : eventColour;
  const on = readableOn(shown).text;

  return (
    <StepFrame
      step="tickets"
      title="Tickets and check-in"
      collect={() =>
        override && !/^#[0-9a-fA-F]{6}$/.test(colour)
          ? { error: "The ticket colour needs to look like #0f5c5c." }
          : { patch: { ticketDesign: { colour: override ? colour : null, showChurch }, scanDetails: scan } }
      }
    >
      <section aria-labelledby="design" className="flex flex-col gap-3">
        <h2 id="design" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
          Ticket design
        </h2>
        <div className="rounded-lg border border-line bg-card p-4">
          <div className="overflow-hidden rounded-md" style={{ background: shown, color: on }}>
            <div className="flex flex-col gap-1 p-4">
              {showChurch && event?.hostedBy ? <div className="text-small font-semibold">{event.hostedBy}</div> : null}
              <div className="font-display text-h3">{event?.title || "Your event"}</div>
              <div className="font-semibold tracking-[0.04em] tabular-nums">EE-TKT-7K3M9Q</div>
            </div>
          </div>
        </div>
        <p className="text-small text-ink-muted">The ticket uses your event colours from step 2.</p>
        <Toggle label="Use a different colour for the ticket" description="Off keeps the ticket matching your event." checked={override} onChange={setOverride} />
        {override ? (
          <div className="flex items-center gap-2">
            <input type="color" aria-label="Ticket colour picker" value={colour} onChange={(e) => setColour(e.target.value)} className="size-12 rounded-sm border border-line-strong bg-field p-1" />
            <input aria-label="Ticket colour, hex code" value={colour} onChange={(e) => setColour(e.target.value)} maxLength={7} className="box-border min-h-12 w-40 rounded-sm border border-line-strong bg-field px-3 uppercase" />
          </div>
        ) : null}
        <Toggle label="Show church name" checked={showChurch} onChange={setShowChurch} />
      </section>

      <section aria-labelledby="staff" className="flex flex-col gap-2">
        <h2 id="staff" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
          Check-in staff
        </h2>
        <p className="text-small text-ink-muted">They can scan and search at this event only. They never see reports or amounts paid.</p>
        <Alert tone="info" title="Invite staff once your Team screen is ready">
          For now, anyone on your team can open check-in from the main page. Inviting people to a single event arrives with Team.
        </Alert>
      </section>

      <section aria-labelledby="scan" className="flex flex-col gap-1">
        <h2 id="scan" className="font-sans text-[20px] leading-[26px] font-semibold tracking-normal">
          Details shown after a scan
        </h2>
        <p className="text-small text-ink-muted">When a ticket is scanned, staff see these details with the result. Name and ticket type are always shown.</p>
        <div className="mt-2 border-t border-line">
          {scanOptions.map((o) => (
            <div key={o.key} className="border-b border-line">
              <Toggle label={o.label} description={o.text} checked={scan[o.key]} onChange={(v) => setScan({ ...scan, [o.key]: v })} />
            </div>
          ))}
        </div>
        <p className="text-small text-ink-muted">These details are saved on the phone when staff download the list, so they work offline.</p>
      </section>
    </StepFrame>
  );
}
