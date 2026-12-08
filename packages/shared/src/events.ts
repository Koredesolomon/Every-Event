import { z } from 'zod';

export const EVENT_CATEGORIES = ['Worship', 'Conference', 'Youth', 'Training', 'Fellowship', 'Outreach', 'Other'] as const;
export const HEADING_FONTS = ['Fraunces', 'Lora', 'Figtree'] as const;
export const MAX_GROUP_SIZE = 200;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a colour like #0f5c5c.');

export const brandingSchema = z.object({
  mode: z.enum(['default', 'brand-kit', 'custom']).default('default'),
  main: hex.default('#0f5c5c'),
  accent: hex.default('#c7db5a'),
  headingFont: z.enum(HEADING_FONTS).default('Fraunces'),
});

export const formQuestionSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().trim().min(1, 'Write the question.').max(160),
  kind: z.enum(['short', 'yesno', 'choice']),
  required: z.boolean(),
  /** Only for kind "choice". */
  options: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
});

export const ticketDesignSchema = z.object({
  /** Null keeps the ticket in the event's own colours. */
  colour: hex.nullable().default(null),
  showChurch: z.boolean().default(true),
});

/** What staff see after a scan. Name and ticket type are always shown. */
export const scanDetailsSchema = z.object({
  church: z.boolean().default(true),
  contact: z.boolean().default(true),
  answers: z.boolean().default(true),
  payment: z.boolean().default(true),
  group: z.boolean().default(true),
});

export const earlyBirdSchema = z.object({
  enabled: z.boolean().default(false),
  priceKobo: z.number().int().min(0).default(0),
  /** ISO time the lower price ends. */
  endsAt: z.string().nullable().default(null),
});

export const ticketTypeInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, 'Name this ticket.').max(80),
  priceKobo: z.number().int().min(0).max(1_000_000_000),
  limit: z.number().int().min(1).nullable(),
});

const iso = z.string().datetime({ offset: true }).nullable();

/** Every field optional: each wizard step saves only what it shows. */
export const eventPatchSchema = z
  .object({
    type: z.enum(['free', 'paid']),
    title: z.string().trim().max(120),
    category: z.string().trim().max(40),
    description: z.string().trim().max(4000),
    hostedBy: z.string().trim().max(120),
    branding: brandingSchema,
    startsAt: iso,
    endsAt: iso,
    online: z.boolean(),
    venue: z.string().trim().max(160),
    address: z.string().trim().max(240),
    mapLink: z.string().trim().max(500),
    onlineLink: z.string().trim().max(500),
    registrationOpensAt: iso,
    registrationClosesAt: iso,
    capacity: z.number().int().min(1).max(1_000_000).nullable(),
    groupRegistration: z.boolean(),
    requireLogin: z.boolean(),
    acceptCoupons: z.boolean(),
    earlyBird: earlyBirdSchema,
    formQuestions: z.array(formQuestionSchema).max(30),
    ticketDesign: ticketDesignSchema,
    scanDetails: scanDetailsSchema,
    visibility: z.enum(['public', 'link']),
    ticketTypes: z.array(ticketTypeInputSchema).max(12),
  })
  .partial();

export type EventPatch = z.infer<typeof eventPatchSchema>;
export type Branding = z.infer<typeof brandingSchema>;
export type FormQuestion = z.infer<typeof formQuestionSchema>;
export type TicketDesign = z.infer<typeof ticketDesignSchema>;
export type ScanDetails = z.infer<typeof scanDetailsSchema>;
export type EarlyBird = z.infer<typeof earlyBirdSchema>;

export type EventStatus = 'draft' | 'published' | 'paused' | 'ended' | 'cancelled';

export type TicketTypeDto = { id: string; name: string; priceKobo: number; limit: number | null; registered: number };

/** An event as the web app sees it. Times are ISO strings. */
export type EventDto = {
  id: string;
  slug: string;
  orgSlug: string;
  type: 'free' | 'paid';
  status: EventStatus;
  title: string;
  category: string;
  description: string;
  hostedBy: string;
  branding: Branding;
  startsAt: string | null;
  endsAt: string | null;
  online: boolean;
  venue: string;
  address: string;
  mapLink: string;
  onlineLink: string;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  capacity: number | null;
  groupRegistration: boolean;
  requireLogin: boolean;
  acceptCoupons: boolean;
  earlyBird: EarlyBird;
  formQuestions: FormQuestion[];
  ticketDesign: TicketDesign;
  scanDetails: ScanDetails;
  visibility: 'public' | 'link';
  ticketTypes: TicketTypeDto[];
  registered: number;
  checkedIn: number;
  /** Tickets that are issued: free registrations and confirmed payments. */
  confirmed: number;
  /** Bank transfers waiting to be confirmed. */
  pending: number;
  /** Money from confirmed payments, in kobo. */
  moneyKobo: number;
  publishedAt: string | null;
  updatedAt: string;
};

export type PublishProblem = { step: 'details' | 'date' | 'registration' | 'form' | 'tickets'; message: string };

/** What is still missing before an event can go live. Used by the publish step and enforced again by the API. */
export function publishProblems(e: Pick<EventDto, 'type' | 'title' | 'startsAt' | 'online' | 'venue' | 'onlineLink' | 'capacity' | 'ticketTypes' | 'registrationClosesAt' | 'endsAt'>): PublishProblem[] {
  const problems: PublishProblem[] = [];
  if (!e.title.trim()) problems.push({ step: 'details', message: 'Give the event a title.' });
  if (!e.startsAt) problems.push({ step: 'date', message: 'Set the date and start time.' });
  if (e.startsAt && e.endsAt && new Date(e.endsAt) <= new Date(e.startsAt)) {
    problems.push({ step: 'date', message: 'The end must be after the start.' });
  }
  if (e.online ? !e.onlineLink.trim() : !e.venue.trim()) {
    problems.push({ step: 'date', message: e.online ? 'Add the link people will join on.' : 'Add the venue.' });
  }
  if (!e.capacity) problems.push({ step: 'registration', message: 'Set the number of spaces.' });
  if (e.registrationClosesAt && e.startsAt && new Date(e.registrationClosesAt) > new Date(e.endsAt ?? e.startsAt)) {
    problems.push({ step: 'registration', message: 'Registration should close before the event ends.' });
  }
  if (e.type === 'paid') {
    if (e.ticketTypes.length === 0) problems.push({ step: 'registration', message: 'Add at least one ticket type.' });
    if (e.ticketTypes.some((t) => t.priceKobo <= 0)) {
      problems.push({ step: 'registration', message: 'Every ticket on a paid event needs a price. Use a free event if there is no price.' });
    }
  }
  return problems;
}

/* West Africa Time is UTC+1 all year, so a fixed offset is enough. */

/** "2026-11-20" and "18:00" in WAT to an ISO time. Null when either is empty. */
export function watToIso(date: string, time: string): string | null {
  if (!date) return null;
  const d = new Date(`${date}T${time || '00:00'}:00+01:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** An ISO time to the date and time strings a form input wants, in WAT. */
export function isoToWat(value: string | null): { date: string; time: string } {
  if (!value) return { date: '', time: '' };
  const shifted = new Date(new Date(value).getTime() + 60 * 60 * 1000).toISOString();
  return { date: shifted.slice(0, 10), time: shifted.slice(11, 16) };
}

export function slugify(text: string, fallback = 'event'): string {
  const slug = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || fallback;
}

/** Black or white, whichever reads better on this colour, and the contrast ratio of that pairing. */
export function readableOn(background: string): { text: '#ffffff' | '#0f1f1f'; ratio: number } {
  const lum = (hexColour: string) => {
    const n = parseInt(hexColour.slice(1), 16);
    const channel = (v: number) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
  };
  const bg = lum(background);
  const white = 1.05 / (bg + 0.05);
  const dark = (bg + 0.05) / (lum('#0f1f1f') + 0.05);
  return white >= dark ? { text: '#ffffff', ratio: white } : { text: '#0f1f1f', ratio: dark };
}
