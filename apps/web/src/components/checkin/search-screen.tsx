"use client";

import { Clock, Search } from "lucide-react";
import { useState } from "react";
import { CheckInBar, CheckInPage } from "@/components/checkin/screen";
import { ResultView } from "@/components/checkin/result-view";
import { Button, Pill } from "@/components/ui";
import type { CheckInEventDto } from "@everyevent/shared";
import { lookupTicket, searchTickets, type ScanResult } from "@/lib/checkin-data";
import { formatTime } from "@/lib/format";
import { useCheckIn } from "@/lib/use-checkin";

export function SearchScreen({ event }: { event: CheckInEventDto }) {
  const { store, markCheckedIn } = useCheckIn(event.id);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const matches = searchTickets(store.list, query);
  const checkedInCount = Math.max(event.checkedIn, store.list.filter((t) => t.checkedInAt || store.used[t.code]).length);

  function checkIn(code: string) {
    const found = lookupTicket(store.list, code, store.used);
    if (found.kind === "valid") markCheckedIn(found.ticket.code);
    setResult(found);
  }

  return (
    <CheckInPage>
      <CheckInBar back={`/check-in/${event.id}/scan`} backLabel="Back to scanning" right={<span />} />
      <main id="main" className="flex flex-1 flex-col gap-4 px-6 pt-6">
        <h1 className="text-h1">Find someone</h1>
        <div className="flex flex-col gap-2">
          <label htmlFor="q" className="text-small font-semibold">
            Name, email, phone or ticket code
          </label>
          <div className="relative">
            <Search size={20} strokeWidth={1.5} aria-hidden="true" className="absolute top-4 left-3 text-ink-muted" />
            <input
              id="q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
              autoComplete="off"
              className="box-border min-h-[52px] w-full rounded-sm border-2 border-teal bg-field pr-3 pl-10 text-[18px] text-ink"
            />
          </div>
          <span className="text-small text-ink-muted" aria-live="polite">
            {query.trim()
              ? `Searching the list on this phone. ${matches.length} ${matches.length === 1 ? "match" : "matches"}.`
              : "Searching the list on this phone."}
          </span>
        </div>

        {matches.length > 0 ? (
          <ul className="m-0 flex list-none flex-col rounded-md border border-line bg-card p-0">
            {matches.map((t) => {
              const usedAt = store.used[t.code]?.at ?? t.checkedInAt;
              return (
                <li key={t.code} className="flex min-h-20 items-center gap-3 border-t border-line px-4 py-3 first:border-t-0">
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                    <span className="font-semibold">{t.name}</span>
                    <span className="text-small text-ink-muted">
                      {t.type} · {t.church}
                    </span>
                    {t.status === "cancelled" ? (
                      <Pill tone="error">Cancelled</Pill>
                    ) : t.status === "unpaid" ? (
                      <Pill tone="warning">Not paid yet</Pill>
                    ) : usedAt ? (
                      <Pill tone="warning" icon={<Clock size={14} aria-hidden="true" />}>
                        Already checked in at {formatTime(usedAt)}
                      </Pill>
                    ) : (
                      <Pill tone="neutral">Not checked in</Pill>
                    )}
                  </div>
                  {t.status === "valid" && !usedAt ? (
                    <Button variant="secondary" size="lg" onClick={() => checkIn(t.code)}>
                      Check in
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : query.trim() ? (
          <p className="text-ink-muted">No one on this list matches. Check the spelling, or try the ticket code.</p>
        ) : null}
      </main>
      <p className="px-6 py-6 text-center text-small text-ink-muted">
        Can&apos;t find them? Ask them to show their ticket email or the code on it.
      </p>
      {result ? <ResultView result={result} checkedInCount={checkedInCount} total={event.total} onDone={() => setResult(null)} /> : null}
    </CheckInPage>
  );
}
