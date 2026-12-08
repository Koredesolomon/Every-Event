"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { SelectField, buttonClasses } from "@/components/ui";
import { cn } from "@/lib/cn";

export type ExportEvent = { id: string; title: string };
type Kind = "registrations" | "attendance" | "payments" | "report";

const kinds: { value: Kind; label: string; text: string; needs?: "payments" }[] = [
  { value: "registrations", label: "Registrations", text: "One row per person, with their church and ticket." },
  { value: "attendance", label: "Attendance", text: "Who checked in, and when." },
  { value: "payments", label: "Payments", text: "Amounts, method and reference. Owners and finance only.", needs: "payments" },
  { value: "report", label: "Report by district, zone and church", text: "Totals at the top level. Open the report to export a lower level." },
];

/** Downloads straight away: the files are small enough that there is no queue to wait in. */
export function ExportForm({ events, canPayments }: { events: ExportEvent[]; canPayments: boolean }) {
  const [kind, setKind] = useState<Kind>("registrations");
  const [eventId, setEventId] = useState(events[0]?.id ?? "");
  const available = kinds.filter((k) => !k.needs || canPayments);

  return (
    <div className="flex max-w-[560px] flex-col gap-5">
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-1 text-small font-semibold">What do you need?</legend>
        {available.map((k) => (
          <label key={k.value} className={cn("flex min-h-14 cursor-pointer items-start gap-3 rounded-md border bg-card p-3", kind === k.value ? "border-2 border-teal p-[11px]" : "border-line-strong")}>
            <input type="radio" name="kind" checked={kind === k.value} onChange={() => setKind(k.value)} className="mt-1 size-5 accent-teal" />
            <span>
              <span className="block font-semibold">{k.label}</span>
              <span className="block text-small text-ink-muted">{k.text}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <SelectField label="Event" value={eventId} onChange={(e) => setEventId(e.target.value)}>
        {events.map((ev) => (
          <option key={ev.id} value={ev.id}>
            {ev.title}
          </option>
        ))}
      </SelectField>
      <p className="text-small text-ink-muted">Format: CSV, which opens in Excel and Google Sheets.</p>
      {/* A plain link, so the browser downloads the file instead of Next trying to open it as a page. */}
      <a
        href={`/api/events/${eventId}/exports/${kind}`}
        download
        className={buttonClasses({ size: "lg", className: "self-start", disabled: !eventId })}
      >
        <Download size={18} aria-hidden="true" />
        Download
      </a>
    </div>
  );
}
