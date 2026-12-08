import { z } from 'zod';

export type CheckInEventDto = {
  id: string;
  title: string;
  startsAt: string | null;
  venue: string;
  online: boolean;
  /** Tickets that can be scanned: issued ones only. */
  total: number;
  checkedIn: number;
};

/** One ticket on the downloaded list. Fields the organiser switched off for staff are left empty by the server. */
export type CheckInTicket = {
  code: string;
  name: string;
  type: string;
  status: 'valid' | 'cancelled' | 'unpaid';
  church: string;
  zone: string;
  phone: string;
  email: string;
  extras: { label: string; value: string }[];
  /** "Paid", "Free" or "Pending transfer". Empty when switched off. Never the amount. */
  payment: string;
  group: string;
  checkedInAt: string | null;
  checkedInBy: string | null;
};

export const scansSchema = z.object({
  scans: z
    .array(z.object({ code: z.string().trim().min(1).max(40), at: z.string().datetime({ offset: true }) }))
    .min(1)
    .max(500),
});

export type ScanOutcome =
  | { code: string; result: 'ok' }
  | { code: string; result: 'duplicate'; name: string; at: string; by: string | null }
  | { code: string; result: 'cancelled' | 'unpaid' | 'unknown' | 'wrong-event'; name?: string };

export type ScanSyncResult = { results: ScanOutcome[]; checkedIn: number };
