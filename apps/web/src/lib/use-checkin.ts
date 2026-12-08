"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { CheckInTicket, ScanSyncResult } from "@everyevent/shared";
import type { UsedEntry } from "./checkin-data";

export type NeedsLook = { code: string; name: string; note: string };

type Store = {
  downloadedAt: string | null;
  list: CheckInTicket[];
  /** code -> when and by whom, for scans made on this phone */
  used: Record<string, UsedEntry>;
  /** Scans made here and not yet sent. */
  pending: { code: string; at: string }[];
  lastSyncedAt: string | null;
  lastSyncedCount: number;
  needsLook: NeedsLook[];
};

const empty: Store = { downloadedAt: null, list: [], used: {}, pending: [], lastSyncedAt: null, lastSyncedCount: 0, needsLook: [] };
const key = (eventId: string) => `ee-checkin:${eventId}`;
const clock = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function read(eventId: string): string {
  try {
    return localStorage.getItem(key(eventId)) ?? "";
  } catch {
    return "";
  }
}

function subscribeOnline(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

export type SyncOutcome = { ok: true } | { ok: false; message: string };

/**
 * What this phone knows about one event: the downloaded ticket list, the scans made here, and what is still waiting to be sent.
 * It lives in localStorage so it survives a reload and works with no signal.
 */
export function useCheckIn(eventId: string) {
  // null on the server, a string (maybe empty) in the browser. That difference is how `ready` is known.
  const raw = useSyncExternalStore(subscribe, () => read(eventId), () => null);
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);

  const store = useMemo<Store>(() => {
    if (!raw) return empty;
    try {
      return { ...empty, ...(JSON.parse(raw) as Partial<Store>) };
    } catch {
      return empty;
    }
  }, [raw]);

  const update = useCallback(
    (change: (s: Store) => Store) => {
      let current = empty;
      try {
        current = { ...empty, ...(JSON.parse(read(eventId) || "null") as Partial<Store> | null) };
      } catch {
        // Corrupt value: start clean.
      }
      try {
        localStorage.setItem(key(eventId), JSON.stringify(change(current)));
      } catch {
        // Storage full or blocked: the scan still shows on screen, it will just not survive a reload.
      }
      notify();
    },
    [eventId],
  );

  const downloadList = useCallback(async (): Promise<SyncOutcome> => {
    try {
      const response = await fetch(`/api/checkin/events/${eventId}/list`);
      if (!response.ok) return { ok: false, message: "We could not download the list. Check your connection and try again." };
      const list = (await response.json()) as CheckInTicket[];
      update((s) => ({ ...s, list, downloadedAt: clock() }));
      return { ok: true };
    } catch {
      return { ok: false, message: "We could not reach the server. Download the list again when you have signal." };
    }
  }, [eventId, update]);

  const markCheckedIn = useCallback(
    (code: string) => {
      const at = new Date().toISOString();
      update((s) => ({ ...s, used: { ...s.used, [code]: { at, by: "This phone" } }, pending: [...s.pending, { code, at }] }));
    },
    [update],
  );

  const sync = useCallback(async (): Promise<SyncOutcome> => {
    const pending = (JSON.parse(read(eventId) || "{}") as Partial<Store>).pending ?? [];
    if (pending.length === 0) return { ok: true };
    try {
      const response = await fetch(`/api/checkin/events/${eventId}/scans`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ scans: pending }),
      });
      if (!response.ok) return { ok: false, message: "We could not send the scans. They are safe on this phone. Try again." };
      const body = (await response.json()) as ScanSyncResult;
      update((s) => {
        const used = { ...s.used };
        const needsLook = [...s.needsLook];
        for (const r of body.results) {
          if (r.result === "duplicate") {
            used[r.code] = { at: r.at, by: r.by ?? "Another phone" };
            needsLook.push({ code: r.code, name: r.name, note: `Another phone scanned this ticket first, at ${new Date(r.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}. This scan was kept as a duplicate and nobody was checked in twice.` });
          } else if (r.result !== "ok") {
            needsLook.push({ code: r.code, name: r.name ?? r.code, note: r.result === "wrong-event" ? "This ticket is for a different event." : r.result === "unpaid" ? "Payment was not confirmed for this ticket." : r.result === "cancelled" ? "This ticket was cancelled." : "The server did not know this code." });
          }
        }
        const sent = pending.length;
        return { ...s, used, needsLook, pending: s.pending.slice(sent), lastSyncedAt: clock(), lastSyncedCount: s.lastSyncedCount + sent };
      });
      return { ok: true };
    } catch {
      return { ok: false, message: "We could not reach the server. Your scans are safe on this phone." };
    }
  }, [eventId, update]);

  return { ready: raw !== null, online, store, downloadList, markCheckedIn, sync };
}
