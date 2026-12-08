import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, coupons, desc, eq, events, registrations, sql, type Db } from '@everyevent/db';
import type { CouponDto, CouponInput } from '@everyevent/shared';
import { DB } from '../db/db.module.js';

type CouponRow = typeof coupons.$inferSelect;
type Reader = Pick<Db, 'select'>;

const eventIdsOf = (c: CouponRow) => (Array.isArray(c.eventIds) ? (c.eventIds as string[]) : []);

@Injectable()
export class CouponsService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async list(orgId: string): Promise<CouponDto[]> {
    const rows = await this.db.select().from(coupons).where(eq(coupons.organisationId, orgId)).orderBy(desc(coupons.createdAt));
    const saved = await this.db
      .select({ id: registrations.couponId, total: sql<number>`coalesce(sum(${registrations.discountKobo}), 0)`.mapWith(Number) })
      .from(registrations)
      .innerJoin(events, eq(events.id, registrations.eventId))
      .where(and(eq(events.organisationId, orgId), sql`${registrations.couponId} is not null and ${registrations.status} <> 'cancelled'`))
      .groupBy(registrations.couponId);
    const byId = new Map(saved.map((s) => [s.id, s.total]));
    return rows.map((c) => ({
      id: c.id,
      code: c.code,
      kind: c.kind,
      value: c.value,
      eventIds: eventIdsOf(c),
      maxUses: c.maxUses,
      uses: c.uses,
      expiresAt: c.expiresAt?.toISOString() ?? null,
      active: c.active,
      savedKobo: byId.get(c.id) ?? 0,
    }));
  }

  async create(orgId: string, input: CouponInput) {
    if (input.eventIds.length) {
      const own = await this.db.select({ id: events.id }).from(events).where(and(eq(events.organisationId, orgId), sql`${events.id} = any(${input.eventIds})`));
      if (own.length !== input.eventIds.length) throw new BadRequestException({ message: 'Choose events from your own list.', fieldErrors: { eventIds: 'Choose events from your own list.' } });
    }
    try {
      await this.db.insert(coupons).values({ organisationId: orgId, code: input.code, kind: input.kind, value: input.value, eventIds: input.eventIds, maxUses: input.maxUses, expiresAt: input.expiresAt ? new Date(input.expiresAt) : null });
    } catch (error) {
      const code = (error as { code?: string; cause?: { code?: string } }).cause?.code ?? (error as { code?: string }).code;
      if (code === '23505') throw new ConflictException({ message: 'You already have a coupon with that code.', fieldErrors: { code: 'You already have a coupon with that code.' } });
      throw error;
    }
  }

  async setActive(orgId: string, id: string, active: boolean) {
    const result = await this.db.update(coupons).set({ active }).where(and(eq(coupons.id, id), eq(coupons.organisationId, orgId))).returning({ id: coupons.id });
    if (!result.length) throw new NotFoundException({ message: 'We could not find that coupon.' });
  }

  /**
   * The coupon if it works on this event right now, otherwise a plain-language reason.
   * Pass the transaction's executor to re-check inside it, with the row locked.
   */
  async validate(db: Reader, orgId: string, eventId: string, code: string, lock = false): Promise<CouponRow> {
    const query = db.select().from(coupons).where(and(eq(coupons.organisationId, orgId), eq(coupons.code, code.trim().toUpperCase()))).limit(1);
    const [c] = await (lock ? query.for('update') : query);
    const fail = (message: string) => new BadRequestException({ message, fieldErrors: { coupon: message } });
    if (!c || !c.active) throw fail('That code is not valid.');
    if (c.expiresAt && c.expiresAt < new Date()) throw fail('That code has expired.');
    if (c.maxUses !== null && c.uses >= c.maxUses) throw fail('That code has been used up.');
    const only = eventIdsOf(c);
    if (only.length && !only.includes(eventId)) throw fail('That code does not work for this event.');
    return c;
  }
}
