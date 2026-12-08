"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { useState } from "react";
import { CheckInBar, CheckInPage } from "@/components/checkin/screen";
import type { CheckInEventDto } from "@everyevent/shared";
import { Alert, Button } from "@/components/ui";
import { useCheckIn } from "@/lib/use-checkin";

export function SyncScreen({ event }: { event: CheckInEventDto }) {
  const { online, store, sync } = useCheckIn(event.id);
  const waiting = store.pending.length;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    const result = await sync();
    setBusy(false);
    if (!result.ok) setError(result.message);
  }

  return (
    <CheckInPage>
      {online ? null : (
        <div className="flex items-center gap-3 bg-warning-soft px-4 py-3 text-small font-semibold text-warning" role="status">
          <WifiOff size={20} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
          Offline. Scans will sync when you&apos;re back online.
        </div>
      )}
      <CheckInBar back={`/check-in/${event.id}/scan`} backLabel="Back to scanning" right={<span />} />
      <main id="main" className="flex flex-1 flex-col gap-6 px-6 pt-6">
        {error ? <Alert tone="error" title={error} /> : null}
        <div className="flex flex-col gap-1">
          <h1 className="text-h1">Sync status</h1>
          <p className="text-small text-ink-muted">{event.title}</p>
        </div>

        <div className="flex rounded-md border border-line bg-card">
          <div className="flex flex-1 flex-col gap-0.5 p-4">
            <span className="text-small text-ink-muted">Waiting to sync</span>
            <span className="text-[40px] leading-[44px] font-semibold tabular-nums">{waiting}</span>
            <span className="text-small text-ink-muted">{waiting === 1 ? "scan" : "scans"}</span>
          </div>
          <div className="flex flex-1 flex-col gap-0.5 border-l border-line p-4">
            <span className="text-small text-ink-muted">Last synced</span>
            <span className="text-[24px] leading-[44px] font-semibold tabular-nums">{store.lastSyncedAt ?? "Not yet"}</span>
            <span className="text-small text-ink-muted">{store.lastSyncedCount} scans sent</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="font-sans text-[18px] leading-6 font-semibold tracking-normal">Needs a look</h2>
          {store.needsLook.length === 0 ? (
            <p className="text-small text-ink-muted">Nothing needs your attention.</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {store.needsLook.map((n, i) => (
                <li key={`${n.code}-${i}`} className="flex flex-col gap-1.5 rounded-md border border-line bg-card px-4 py-3">
                  <span className="font-semibold">{n.name}</span>
                  <span className="text-small text-ink-muted">{n.note}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>

      <div className="mt-auto flex flex-col gap-2 border-t border-line px-6 pt-3 pb-6">
        <Button
          size="xl"
          fullWidth
          className="min-h-14"
          disabled={!online || waiting === 0}
          loading={busy}
          onClick={run}
          icon={<RefreshCw size={18} strokeWidth={1.5} aria-hidden="true" />}
        >
          Sync now
        </Button>
        <span className="text-center text-small text-ink-muted">
          {online ? "You can keep scanning while this runs." : "Sync now works once you're back online. You can keep scanning."}
        </span>
      </div>
    </CheckInPage>
  );
}
