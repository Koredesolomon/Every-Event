import type { CheckInTicket } from "@everyevent/shared";

export type ScanResult =
  | { kind: "valid"; ticket: CheckInTicket }
  | { kind: "already"; ticket: CheckInTicket; at: string; by: string }
  | { kind: "cancelled"; ticket: CheckInTicket }
  | { kind: "unpaid"; ticket: CheckInTicket }
  | { kind: "unknown"; code: string };

/** A scan already made on this phone, or one the server told us about at the last sync. */
export type UsedEntry = { at: string; by: string };

/** What a scanned or typed code means, judged only from the list on the phone, so it works with no signal. */
export function lookupTicket(list: CheckInTicket[], code: string, used: Record<string, UsedEntry>): ScanResult {
  const clean = code.trim().toUpperCase();
  const ticket = list.find((t) => t.code === clean);
  if (!ticket) return { kind: "unknown", code: clean };
  if (ticket.status === "cancelled") return { kind: "cancelled", ticket };
  if (ticket.status === "unpaid") return { kind: "unpaid", ticket };
  const here = used[ticket.code];
  if (here) return { kind: "already", ticket, ...here };
  if (ticket.checkedInAt) return { kind: "already", ticket, at: ticket.checkedInAt, by: ticket.checkedInBy ?? "Another phone" };
  return { kind: "valid", ticket };
}

export function searchTickets(list: CheckInTicket[], query: string): CheckInTicket[] {
  const q = query.trim().toLowerCase().replace(/\s/g, "");
  if (!q) return [];
  return list
    .filter((t) => [t.name, t.email, t.phone, t.code].some((field) => field.toLowerCase().replace(/\s/g, "").includes(q)))
    .slice(0, 30);
}
