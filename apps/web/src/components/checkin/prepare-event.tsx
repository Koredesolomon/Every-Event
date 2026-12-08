"use client";

import { Check, Download, Info } from "lucide-react";
import { useState } from "react";
import type { CheckInEventDto } from "@everyevent/shared";
import { CheckInBar, CheckInPage } from "@/components/checkin/screen";
import { Alert, Button, ButtonLink } from "@/components/ui";
import { formatDay, formatTime } from "@/lib/format";
import { useCheckIn } from "@/lib/use-checkin";

const format = (n: number) => n.toLocaleString("en-NG");

/** Download the ticket list before the doors open, so scanning needs no internet. */
export function PrepareEvent({ event }: { event: CheckInEventDto }) {
  const { ready, store, downloadList } = useCheckIn(event.id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = Boolean(store.downloadedAt);
  const count = store.list.length || event.total;

  async function download() {
    setBusy(true);
    setError(null);
    const result = await downloadList();
    setBusy(false);
    if (!result.ok) setError(result.message);
  }

  return (
    <CheckInPage>
      <CheckInBar back="/check-in" backLabel="Back to events" right={<span />} />
      <main id="main" className="flex flex-1 flex-col gap-6 px-6 pt-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-h1">{event.title}</h1>
          <p className="text-small text-ink-muted">
            {event.startsAt ? `${formatDay(event.startsAt)}, ${formatTime(event.startsAt)}` : "Date to be set"}
            {event.venue ? ` · ${event.venue}` : ""}
          </p>
        </div>
        {error ? <Alert tone="error" title={error} /> : null}

        <div className="flex flex-col items-center gap-4 rounded-md border border-line bg-card px-4 py-6 text-center">
          <span className={`flex size-14 items-center justify-center rounded-full ${done ? "bg-checked-in-soft text-checked-in" : "bg-surface-200 text-ink-muted"}`}>
            {done ? <Check size={28} strokeWidth={2} aria-hidden="true" /> : <Download size={28} strokeWidth={1.5} aria-hidden="true" />}
          </span>
          <div>
            <div className="text-[40px] leading-[44px] font-semibold tabular-nums">{format(count)}</div>
            <div className="text-[18px] leading-6 font-semibold">{done ? "tickets ready" : "tickets to download"}</div>
          </div>
          <div className="w-full">
            <div className="h-2 overflow-hidden rounded bg-surface-200">
              <div className="h-2 bg-teal transition-[width]" style={{ width: done ? "100%" : "0%" }} />
            </div>
            <div className="flex justify-between pt-2 text-small text-ink-muted tabular-nums">
              <span>
                {done ? format(count) : 0} of {format(count)} downloaded
              </span>
              {store.downloadedAt ? <span>Updated {store.downloadedAt}</span> : null}
            </div>
          </div>
        </div>

        {done ? (
          <div className="flex gap-3 rounded-md bg-teal-soft px-4 py-3 text-small">
            <Info size={20} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-teal" />
            <span>You can scan without internet now. Scans sync when you&apos;re back online.</span>
          </div>
        ) : (
          <Alert tone="info" title="Download before you go">
            With the list on your phone, scanning keeps working when the signal drops.
          </Alert>
        )}
      </main>

      <div className="mt-auto flex flex-col gap-1 border-t border-line px-6 pt-3 pb-6">
        {done ? (
          <>
            <ButtonLink href={`/check-in/${event.id}/scan`} size="xl" fullWidth className="min-h-14">
              Start scanning
            </ButtonLink>
            <Button variant="text" size="lg" loading={busy} disabled={!ready} onClick={download}>
              Download the list again
            </Button>
          </>
        ) : (
          <Button size="xl" fullWidth className="min-h-14" loading={busy} disabled={!ready} onClick={download}>
            Download the list
          </Button>
        )}
      </div>
    </CheckInPage>
  );
}
