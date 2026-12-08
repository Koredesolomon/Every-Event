"use client";

import { Check, ChevronLeft, Search, WifiOff, Zap } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { Scanner } from "@/components/checkin/scanner";
import { ResultView } from "@/components/checkin/result-view";
import type { CheckInEventDto } from "@everyevent/shared";
import { lookupTicket, type ScanResult } from "@/lib/checkin-data";
import { useCheckIn } from "@/lib/use-checkin";

export function ScanScreen({ event }: { event: CheckInEventDto }) {
  const { store, online, markCheckedIn } = useCheckIn(event.id);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [torch, setTorch] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);

  // Already-checked-in tickets on the list count too, so the figure matches what the server will say.
  const checkedInCount = Math.max(event.checkedIn, store.list.filter((t) => t.checkedInAt || store.used[t.code]).length);

  const handleCode = useCallback(
    (code: string) => {
      const found = lookupTicket(store.list, code, store.used);
      if (found.kind === "valid") markCheckedIn(found.ticket.code);
      setResult(found);
    },
    [store.list, store.used, markCheckedIn],
  );

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-[#0b1a1a] text-[#e8f2f2]">
      <div className="flex min-h-14 items-center justify-between gap-2 px-3 py-2">
        <Link href={`/check-in/${event.id}`} aria-label="Back to the event" className="flex size-11 items-center justify-center text-[#e8f2f2]">
          <ChevronLeft size={22} strokeWidth={1.5} aria-hidden="true" />
        </Link>
        <span className="flex-1 truncate text-center font-semibold">{event.title}</span>
        <Link
          href={`/check-in/${event.id}/sync`}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3 text-label no-underline ${online ? "bg-[#0b2910] text-[#89d291] hover:text-[#89d291]" : "bg-[#3a2a08] text-[#eeb155] hover:text-[#eeb155]"}`}
        >
          {online ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : <WifiOff size={14} aria-hidden="true" />}
          {online ? "Online" : "Offline"}
          {store.pending.length > 0 ? ` · ${store.pending.length} waiting` : ""}
        </Link>
      </div>

      <div className="px-6 pt-2 text-center">
        <div className="text-small text-[#9db5b5]">Checked in</div>
        <div className="text-[40px] leading-[44px] font-semibold tabular-nums">
          {checkedInCount.toLocaleString("en-NG")}{" "}
          <span className="text-[18px] leading-6 font-normal text-[#9db5b5]">of {event.total.toLocaleString("en-NG")}</span>
        </div>
      </div>

      <main id="main" className="flex flex-1 flex-col items-center justify-center gap-6 px-6">
        <Scanner onCode={handleCode} paused={result !== null} torch={torch} onTorchSupport={setTorchSupported} />
        <p className="text-center text-[18px] leading-6 font-semibold">Point the camera at the QR code</p>
      </main>

      <div className="flex flex-col gap-3 px-6 pt-3 pb-8">
        <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-3">
          <button
            type="button"
            aria-pressed={torch}
            disabled={!torchSupported}
            onClick={() => setTorch((v) => !v)}
            className="inline-flex min-h-14 items-center justify-center gap-1.5 rounded-md border-[1.5px] border-[#9db5b5] text-button font-semibold disabled:opacity-40 aria-pressed:bg-[#e8f2f2] aria-pressed:text-[#082727]"
          >
            <Zap size={18} strokeWidth={1.5} aria-hidden="true" />
            Torch
          </button>
          <Link
            href={`/check-in/${event.id}/search`}
            className="flex min-h-14 items-center justify-center gap-2 rounded-md bg-[#83cdcc] text-button font-semibold text-[#082727] no-underline hover:text-[#082727]"
          >
            <Search size={18} strokeWidth={1.5} aria-hidden="true" />
            Search by name or code
          </Link>
        </div>
      </div>

      {result ? (
        <ResultView result={result} checkedInCount={checkedInCount} total={event.total} onDone={() => setResult(null)} />
      ) : null}
    </div>
  );
}
