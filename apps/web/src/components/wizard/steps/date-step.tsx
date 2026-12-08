"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { isoToWat, watToIso } from "@everyevent/shared";
import { TextField } from "@/components/ui";
import { cn } from "@/lib/cn";
import { StepFrame } from "../step-frame";
import { useWizard } from "../wizard-context";

export function DateStep() {
  const { event, setLive } = useWizard();
  const start = isoToWat(event?.startsAt ?? null);
  const end = isoToWat(event?.endsAt ?? null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [startDate, setStartDate] = useState(start.date);
  const [startTime, setStartTime] = useState(start.time || "18:00");
  const [endDate, setEndDate] = useState(end.date);
  const [endTime, setEndTime] = useState(end.time);
  const [online, setOnline] = useState(event?.online ?? false);
  const [venue, setVenue] = useState(event?.venue ?? "");
  const [address, setAddress] = useState(event?.address ?? "");
  const [mapLink, setMapLink] = useState(event?.mapLink ?? "");
  const [onlineLink, setOnlineLink] = useState(event?.onlineLink ?? "");

  const pushLive = (next: { startDate?: string; startTime?: string; endDate?: string; endTime?: string; online?: boolean; venue?: string }) => {
    const sd = next.startDate ?? startDate;
    const st = next.startTime ?? startTime;
    const ed = next.endDate ?? endDate;
    const et = next.endTime ?? endTime;
    setLive({ startsAt: watToIso(sd, st), endsAt: ed ? watToIso(ed, et || st) : null, online: next.online ?? online, venue: next.venue ?? venue });
  };

  return (
    <StepFrame
      step="date"
      title="When and where?"
      onFieldErrors={setErrors}
      collect={() => {
        const startsAt = watToIso(startDate, startTime);
        const endsAt = endDate ? watToIso(endDate, endTime || startTime) : null;
        if (!startsAt) return { error: "Choose the day the event starts." };
        if (endsAt && new Date(endsAt) <= new Date(startsAt)) return { error: "The event must end after it starts." };
        return { patch: { startsAt, endsAt, online, venue, address, mapLink, onlineLink } };
      }}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="Starts on" type="date" value={startDate} onChange={(e) => (setStartDate(e.target.value), pushLive({ startDate: e.target.value }))} error={errors.startsAt} />
        <TextField label="Starts at" type="time" value={startTime} onChange={(e) => (setStartTime(e.target.value), pushLive({ startTime: e.target.value }))} />
        <TextField label="Ends on" type="date" value={endDate} onChange={(e) => (setEndDate(e.target.value), pushLive({ endDate: e.target.value }))} error={errors.endsAt} />
        <TextField label="Ends at" type="time" value={endTime} onChange={(e) => (setEndTime(e.target.value), pushLive({ endTime: e.target.value }))} />
      </div>
      <span className="-mt-3 text-small text-ink-muted">Times are in West Africa Time (WAT).</span>

      <div role="radiogroup" aria-label="Where is it?" className="inline-flex self-start overflow-hidden rounded-md border border-line-strong">
        {[
          { v: false, label: "In person" },
          { v: true, label: "Online" },
        ].map((o) => (
          <button
            key={o.label}
            type="button"
            role="radio"
            aria-checked={online === o.v}
            onClick={() => (setOnline(o.v), pushLive({ online: o.v }))}
            className={cn("flex min-h-11 items-center gap-2 px-5 text-button font-semibold", online === o.v ? "bg-teal text-on-teal" : "bg-card text-ink")}
          >
            {online === o.v ? <Check size={16} strokeWidth={2.5} aria-hidden="true" /> : null}
            {o.label}
          </button>
        ))}
      </div>

      {online ? (
        <TextField label="Link to join" value={onlineLink} onChange={(e) => setOnlineLink(e.target.value)} placeholder="https://" hint="Only people with a ticket see this." />
      ) : (
        <>
          <TextField label="Venue name" value={venue} onChange={(e) => (setVenue(e.target.value), pushLive({ venue: e.target.value }))} />
          <TextField label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
          <TextField label="Map link (optional)" value={mapLink} onChange={(e) => setMapLink(e.target.value)} placeholder="https://maps.google.com/…" hint="Paste a Google Maps link so people can get directions." />
        </>
      )}
    </StepFrame>
  );
}
