import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import {
  and,
  asc,
  desc,
  eq,
  events,
  inArray,
  ne,
  organisations,
  registrations,
  sql,
  ticketTypes,
  type Db,
} from '@everyevent/db';
import {
  brandingSchema,
  earlyBirdSchema,
  formQuestionSchema,
  publishProblems,
  scanDetailsSchema,
  slugify,
  ticketDesignSchema,
  type EventDto,
  type EventPatch,
} from '@everyevent/shared';
import { z } from 'zod';
import { CommunicationsService } from '../communications/communications.service.js';
import { DB } from '../db/db.module.js';

type EventRow = typeof events.$inferSelect;
type TicketRow = typeof ticketTypes.$inferSelect;

const iso = (d: Date | null) => (d ? d.toISOString() : null);

type Counts = { registered: number; confirmed: number; checkedIn: number; pending: number; moneyKobo: number; byTicket: Map<string, number> };

function toDto(row: EventRow, orgSlug: string, tickets: TicketRow[], c: Counts): EventDto {
  return {
    id: row.id,
    slug: row.slug,
    orgSlug,
    type: row.type,
    status: row.status,
    title: row.title,
    category: row.category,
    description: row.description,
    hostedBy: row.hostedBy,
    branding: brandingSchema.parse(row.branding ?? {}),
    startsAt: iso(row.startsAt),
    endsAt: iso(row.endsAt),
    online: row.online,
    venue: row.venue,
    address: row.address,
    mapLink: row.mapLink,
    onlineLink: row.onlineLink,
    registrationOpensAt: iso(row.registrationOpensAt),
    registrationClosesAt: iso(row.registrationClosesAt),
    capacity: row.capacity,
    groupRegistration: row.groupRegistration,
    requireLogin: row.requireLogin,
    acceptCoupons: row.acceptCoupons,
    earlyBird: earlyBirdSchema.parse(row.earlyBird ?? {}),
    formQuestions: z.array(formQuestionSchema).catch([]).parse(row.formQuestions),
    ticketDesign: ticketDesignSchema.parse(row.ticketDesign ?? {}),
    scanDetails: scanDetailsSchema.parse(row.scanDetails ?? {}),
    visibility: row.visibility,
    ticketTypes: tickets.map((t) => ({ id: t.id, name: t.name, priceKobo: t.priceKobo, limit: t.limit, registered: c.byTicket.get(t.id) ?? 0 })),
    registered: c.registered,
    checkedIn: c.checkedIn,
    confirmed: c.confirmed,
    pending: c.pending,
    moneyKobo: c.moneyKobo,
    publishedAt: iso(row.publishedAt),
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class EventsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly comms: CommunicationsService,
  ) {}

  async list(orgId: string): Promise<EventDto[]> {
    const rows = await this.db.select().from(events).where(eq(events.organisationId, orgId)).orderBy(desc(events.createdAt));
    return this.hydrate(orgId, rows);
  }

  async get(orgId: string, id: string): Promise<EventDto> {
    const [row] = await this.db
      .select()
      .from(events)
      .where(and(eq(events.id, id), eq(events.organisationId, orgId)))
      .limit(1);
    if (!row) throw new NotFoundException({ message: 'We could not find that event.' });
    return (await this.hydrate(orgId, [row]))[0]!;
  }

  async create(orgId: string, type: 'free' | 'paid'): Promise<EventDto> {
    const [org] = await this.db.select({ name: organisations.name }).from(organisations).where(eq(organisations.id, orgId)).limit(1);
    const [row] = await this.db
      .insert(events)
      .values({ organisationId: orgId, type, slug: await this.freeSlug(orgId, 'untitled-event'), hostedBy: org?.name ?? '' })
      .returning();
    return (await this.hydrate(orgId, [row!]))[0]!;
  }

  async patch(orgId: string, id: string, patch: EventPatch): Promise<EventDto> {
    const current = await this.get(orgId, id);
    const { ticketTypes: tickets, ...fields } = patch;

    if (fields.type && fields.type !== current.type && current.registered > 0) {
      throw new ConflictException({ message: 'The type is locked because someone has registered.' });
    }
    const set: Partial<typeof events.$inferInsert> = {
      ...fields,
      startsAt: fields.startsAt === undefined ? undefined : fields.startsAt ? new Date(fields.startsAt) : null,
      endsAt: fields.endsAt === undefined ? undefined : fields.endsAt ? new Date(fields.endsAt) : null,
      registrationOpensAt:
        fields.registrationOpensAt === undefined ? undefined : fields.registrationOpensAt ? new Date(fields.registrationOpensAt) : null,
      registrationClosesAt:
        fields.registrationClosesAt === undefined ? undefined : fields.registrationClosesAt ? new Date(fields.registrationClosesAt) : null,
      updatedAt: new Date(),
    };
    // The public link follows the title until the event goes live. After that it never moves.
    if (fields.title !== undefined && current.status === 'draft') {
      const base = slugify(fields.title, 'untitled-event');
      const alreadyFits = current.slug === base || new RegExp(`^${base}-[0-9a-f]{4}$`).test(current.slug);
      if (!alreadyFits) set.slug = await this.freeSlug(orgId, base, id);
    }

    await this.db.transaction(async (tx) => {
      await tx.update(events).set(set).where(eq(events.id, id));
      if (tickets) {
        const keep = tickets.flatMap((t) => (t.id ? [t.id] : []));
        const existing = await tx.select({ id: ticketTypes.id }).from(ticketTypes).where(eq(ticketTypes.eventId, id));
        const drop = existing.map((t) => t.id).filter((tid) => !keep.includes(tid));
        if (drop.length) await tx.delete(ticketTypes).where(inArray(ticketTypes.id, drop));
        for (const [order, t] of tickets.entries()) {
          const values = { name: t.name, priceKobo: t.priceKobo, limit: t.limit, sortOrder: order };
          if (t.id && existing.some((e) => e.id === t.id)) await tx.update(ticketTypes).set(values).where(eq(ticketTypes.id, t.id));
          else await tx.insert(ticketTypes).values({ ...values, eventId: id });
        }
      }
    });
    return this.get(orgId, id);
  }

  async publish(orgId: string, id: string): Promise<EventDto> {
    const event = await this.get(orgId, id);
    if (event.status !== 'draft') throw new ConflictException({ message: 'This event is already published.' });
    const problems = publishProblems(event);
    if (problems.length) {
      throw new BadRequestException({ message: problems[0]!.message, problems });
    }
    await this.db.update(events).set({ status: 'published', publishedAt: new Date(), updatedAt: new Date() }).where(eq(events.id, id));
    return this.get(orgId, id);
  }

  async setStatus(orgId: string, id: string, action: 'pause' | 'resume' | 'cancel', userId: string | null = null): Promise<EventDto> {
    const event = await this.get(orgId, id);
    const next = { pause: 'paused', resume: 'published', cancel: 'cancelled' } as const;
    const allowed = {
      pause: event.status === 'published',
      resume: event.status === 'paused',
      cancel: event.status === 'published' || event.status === 'paused',
    }[action];
    if (!allowed) throw new ConflictException({ message: `You cannot do that while the event is ${event.status}.` });
    await this.db.update(events).set({ status: next[action], updatedAt: new Date() }).where(eq(events.id, id));
    // Cancelling tells everyone who registered, so no one turns up to a closed door.
    if (action === 'cancel') await this.comms.announceCancellation(id, userId);
    return this.get(orgId, id);
  }

  /** Only drafts can be deleted. Anything that was ever live is cancelled instead, so its tickets stay valid records. */
  async remove(orgId: string, id: string) {
    const event = await this.get(orgId, id);
    if (event.status !== 'draft') throw new ConflictException({ message: 'Only drafts can be deleted. Cancel a live event instead.' });
    await this.db.delete(events).where(eq(events.id, id));
  }

  private async hydrate(orgId: string, rows: EventRow[]): Promise<EventDto[]> {
    if (rows.length === 0) return [];
    const ids = rows.map((r) => r.id);
    const [org] = await this.db.select({ slug: organisations.slug }).from(organisations).where(eq(organisations.id, orgId)).limit(1);
    const tickets = await this.db.select().from(ticketTypes).where(inArray(ticketTypes.eventId, ids)).orderBy(asc(ticketTypes.sortOrder));
    const people = await this.db
      .select({
        eventId: registrations.eventId,
        ticketTypeId: registrations.ticketTypeId,
        status: registrations.status,
        amountKobo: registrations.amountKobo,
        checkedIn: sql<number>`(${registrations.checkedInAt} is not null)::int`.mapWith(Number),
      })
      .from(registrations)
      .where(and(inArray(registrations.eventId, ids), ne(registrations.status, 'cancelled')));
    return rows.map((row) => {
      const mine = people.filter((p) => p.eventId === row.id);
      const byTicket = new Map<string, number>();
      for (const p of mine) if (p.ticketTypeId) byTicket.set(p.ticketTypeId, (byTicket.get(p.ticketTypeId) ?? 0) + 1);
      const counts: Counts = {
        registered: mine.length,
        confirmed: mine.filter((p) => p.status === 'confirmed').length,
        checkedIn: mine.reduce((n, p) => n + p.checkedIn, 0),
        pending: mine.filter((p) => p.status === 'pending_transfer').length,
        moneyKobo: mine.filter((p) => p.status === 'confirmed').reduce((n, p) => n + p.amountKobo, 0),
        byTicket,
      };
      return toDto(row, org?.slug ?? '', tickets.filter((t) => t.eventId === row.id), counts);
    });
  }

  private async freeSlug(orgId: string, base: string, ignoreId?: string) {
    for (let attempt = 0; attempt < 6; attempt++) {
      const candidate = attempt === 0 ? base : `${base}-${randomBytes(2).toString('hex')}`;
      const [taken] = await this.db
        .select({ id: events.id })
        .from(events)
        .where(and(eq(events.organisationId, orgId), eq(events.slug, candidate), ...(ignoreId ? [ne(events.id, ignoreId)] : [])))
        .limit(1);
      if (!taken) return candidate;
    }
    return `${base}-${randomBytes(4).toString('hex')}`;
  }
}
