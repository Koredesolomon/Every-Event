import { background } from '../mail/background.js';
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, events, ilike, organisations, inArray, ne, or, registrations, sql, ticketTypes, type Db } from '@everyevent/db';
import type { PaymentRow, PaymentsDto, RegistrationRow, RegistrationsPage } from '@everyevent/shared';
import { z } from 'zod';
import { DB } from '../db/db.module.js';
import { eventBrand } from '../mail/brand.js';
import { MailService } from '../mail/mail.service.js';

const PAGE_SIZE = 25;

type Joined = { r: typeof registrations.$inferSelect; t: typeof ticketTypes.$inferSelect | null; e: typeof events.$inferSelect };

@Injectable()
export class RegistrationsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly mail: MailService,
  ) {}

  private async eventOf(orgId: string, eventId: string) {
    const [e] = await this.db.select().from(events).where(and(eq(events.id, eventId), eq(events.organisationId, orgId))).limit(1);
    if (!e) throw new NotFoundException({ message: 'We could not find that event.' });
    return e;
  }

  private async brandFor(orgId: string, e: typeof events.$inferSelect) {
    const [org] = await this.db.select({ name: organisations.name }).from(organisations).where(eq(organisations.id, orgId)).limit(1);
    return eventBrand(e, org?.name ?? '');
  }

  private async rowOf(orgId: string, id: string): Promise<Joined> {
    const [row] = await this.db
      .select({ r: registrations, t: ticketTypes, e: events })
      .from(registrations)
      .innerJoin(events, eq(events.id, registrations.eventId))
      .leftJoin(ticketTypes, eq(ticketTypes.id, registrations.ticketTypeId))
      .where(and(eq(registrations.id, id), eq(events.organisationId, orgId)))
      .limit(1);
    if (!row) throw new NotFoundException({ message: 'We could not find that registration.' });
    return row;
  }

  private toRow(j: Joined, groupSizes: Map<string, number>): RegistrationRow {
    const { r, t } = j;
    return {
      id: r.id,
      code: r.code,
      name: r.name,
      email: r.email,
      phone: r.phone,
      church: r.church,
      zone: r.zone,
      district: r.district,
      ticketType: t?.name ?? 'General',
      status: r.status,
      isLeader: r.isLeader,
      groupSize: r.isLeader && r.groupId ? (groupSizes.get(r.groupId) ?? 1) : 1,
      groupId: r.groupId,
      amountKobo: r.amountKobo,
      reference: r.reference,
      answers: z.record(z.string(), z.string()).catch({}).parse(r.answers),
      registeredAt: r.createdAt.toISOString(),
      checkedInAt: r.checkedInAt?.toISOString() ?? null,
    };
  }

  private async groupSizes(groupIds: (string | null)[]) {
    const ids = [...new Set(groupIds.filter((g): g is string => Boolean(g)))];
    const map = new Map<string, number>();
    if (ids.length === 0) return map;
    const rows = await this.db
      .select({ groupId: registrations.groupId, n: sql<number>`count(*)`.mapWith(Number) })
      .from(registrations)
      .where(inArray(registrations.groupId, ids))
      .groupBy(registrations.groupId);
    for (const r of rows) if (r.groupId) map.set(r.groupId, r.n);
    return map;
  }

  async list(orgId: string, eventId: string, opts: { q?: string; status?: string; page: number }): Promise<RegistrationsPage> {
    const event = await this.eventOf(orgId, eventId);
    const base = eq(registrations.eventId, eventId);
    const statusFilter =
      opts.status === 'confirmed' ? eq(registrations.status, 'confirmed')
      : opts.status === 'pending' ? inArray(registrations.status, ['pending_transfer', 'payment_failed'])
      : opts.status === 'cancelled' ? eq(registrations.status, 'cancelled')
      : undefined;
    const q = opts.q?.trim();
    const search = q
      ? or(ilike(registrations.name, `%${q}%`), ilike(registrations.email, `%${q}%`), ilike(registrations.phone, `%${q.replace(/\s/g, '')}%`), ilike(registrations.code, `%${q}%`), ilike(registrations.church, `%${q}%`), ilike(registrations.zone, `%${q}%`), ilike(registrations.district, `%${q}%`))
      : undefined;

    const rows = await this.db
      .select({ r: registrations, t: ticketTypes, e: events })
      .from(registrations)
      .innerJoin(events, eq(events.id, registrations.eventId))
      .leftJoin(ticketTypes, eq(ticketTypes.id, registrations.ticketTypeId))
      .where(and(base, statusFilter, search))
      .orderBy(desc(registrations.createdAt), registrations.isLeader)
      .limit(PAGE_SIZE)
      .offset((Math.max(1, opts.page) - 1) * PAGE_SIZE);

    const counts = await this.db
      .select({ status: registrations.status, n: sql<number>`count(*)`.mapWith(Number) })
      .from(registrations)
      .where(base)
      .groupBy(registrations.status);
    const n = (...s: string[]) => counts.filter((c) => s.includes(c.status)).reduce((a, c) => a + c.n, 0);

    const sizes = await this.groupSizes(rows.map((x) => x.r.groupId));
    return {
      rows: rows.map((x) => this.toRow(x, sizes)),
      page: Math.max(1, opts.page),
      pageSize: PAGE_SIZE,
      counts: { all: n('confirmed', 'pending_transfer', 'payment_failed', 'cancelled'), confirmed: n('confirmed'), pending: n('pending_transfer', 'payment_failed'), cancelled: n('cancelled') },
      eventTitle: event.title,
    };
  }

  async get(orgId: string, id: string): Promise<RegistrationRow & { eventId: string; eventTitle: string }> {
    const j = await this.rowOf(orgId, id);
    const sizes = await this.groupSizes([j.r.groupId]);
    return { ...this.toRow(j, sizes), eventId: j.e.id, eventTitle: j.e.title };
  }

  /** Bank transfer received: the ticket becomes valid and the holder is emailed. */
  async confirm(orgId: string, id: string) {
    const j = await this.rowOf(orgId, id);
    if (j.r.status === 'cancelled') throw new ConflictException({ message: 'This registration was cancelled.' });
    if (j.r.status === 'confirmed') return this.get(orgId, id);
    await this.db.update(registrations).set({ status: 'confirmed' }).where(eq(registrations.id, id));
    background(this.mail.sendTickets(j.r.email, { name: j.r.name, eventTitle: j.e.title, when: '', tickets: [{ name: j.r.name, code: j.r.code }], paid: false, reference: null, brand: await this.brandFor(orgId, j.e) }));
    return this.get(orgId, id);
  }

  /** "Not received": the transfer did not arrive, so the ticket stays unissued. */
  async reject(orgId: string, id: string) {
    const j = await this.rowOf(orgId, id);
    if (j.r.status !== 'pending_transfer') throw new ConflictException({ message: 'Only a waiting transfer can be marked as not received.' });
    await this.db.update(registrations).set({ status: 'payment_failed' }).where(eq(registrations.id, id));
    return this.get(orgId, id);
  }

  async cancel(orgId: string, id: string) {
    await this.rowOf(orgId, id);
    await this.db.update(registrations).set({ status: 'cancelled' }).where(eq(registrations.id, id));
    return this.get(orgId, id);
  }

  async checkIn(orgId: string, id: string) {
    const j = await this.rowOf(orgId, id);
    if (j.r.status !== 'confirmed') throw new ConflictException({ message: 'Only a confirmed ticket can be checked in.' });
    if (j.r.checkedInAt) throw new ConflictException({ message: 'This person is already checked in.' });
    await this.db.update(registrations).set({ checkedInAt: new Date() }).where(eq(registrations.id, id));
    return this.get(orgId, id);
  }

  async resend(orgId: string, id: string) {
    const j = await this.rowOf(orgId, id);
    if (j.r.status !== 'confirmed') throw new ConflictException({ message: 'Only a confirmed ticket can be sent.' });
    background(this.mail.sendTickets(j.r.email, { name: j.r.name, eventTitle: j.e.title, when: '', tickets: [{ name: j.r.name, code: j.r.code }], paid: false, reference: null, brand: await this.brandFor(orgId, j.e) }));
  }

  async csv(orgId: string, eventId: string): Promise<string> {
    await this.eventOf(orgId, eventId);
    const rows = await this.db
      .select({ r: registrations, t: ticketTypes, e: events })
      .from(registrations)
      .innerJoin(events, eq(events.id, registrations.eventId))
      .leftJoin(ticketTypes, eq(ticketTypes.id, registrations.ticketTypeId))
      .where(eq(registrations.eventId, eventId))
      .orderBy(registrations.createdAt);
    const cell = (v: string | number | null) => {
      const s = String(v ?? '');
      // A leading = + - @ would run as a formula in Excel, so it is neutralised.
      const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
      return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
    };
    const head = ['Name', 'Email', 'Phone', 'Church', 'Zone', 'District', 'Ticket', 'Status', 'Amount (NGN)', 'Reference', 'Ticket code', 'Checked in', 'Registered'];
    const lines = rows.map(({ r, t }) =>
      [r.name, r.email, r.phone, r.church, r.zone, r.district, t?.name ?? 'General', r.status, r.amountKobo / 100, r.reference, r.code, r.checkedInAt?.toISOString() ?? '', r.createdAt.toISOString()].map(cell).join(','),
    );
    return [head.join(','), ...lines].join('\r\n');
  }

  async payments(orgId: string, eventId: string, status?: string): Promise<PaymentsDto> {
    const event = await this.eventOf(orgId, eventId);
    const rows = await this.db
      .select({ r: registrations, t: ticketTypes, e: events })
      .from(registrations)
      .innerJoin(events, eq(events.id, registrations.eventId))
      .leftJoin(ticketTypes, eq(ticketTypes.id, registrations.ticketTypeId))
      .where(and(eq(registrations.eventId, eventId), ne(registrations.amountKobo, 0)))
      .orderBy(desc(registrations.createdAt));
    const sizes = await this.groupSizes(rows.map((x) => x.r.groupId));
    const all: PaymentRow[] = rows.map((x) => ({ ...this.toRow(x, sizes), eventTitle: event.title }));
    const by = (s: string) => all.filter((p) => p.status === s);
    const sum = (list: PaymentRow[]) => list.reduce((n, p) => n + p.amountKobo, 0);
    const paid = by('confirmed');
    const pending = by('pending_transfer');
    const failed = by('payment_failed');
    const cancelled = by('cancelled');
    const filtered = status === 'paid' ? paid : status === 'pending' ? pending : status === 'failed' ? failed : status === 'cancelled' ? cancelled : all;
    return {
      summary: { collectedKobo: sum(paid), collectedCount: paid.length, pendingKobo: sum(pending), pendingCount: pending.length, cancelledKobo: sum(cancelled), cancelledCount: cancelled.length },
      waiting: [...pending].reverse(),
      all: filtered,
      counts: { all: all.length, paid: paid.length, pending: pending.length, failed: failed.length, cancelled: cancelled.length },
    };
  }
}
