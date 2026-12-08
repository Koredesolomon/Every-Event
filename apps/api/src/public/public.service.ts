import { background } from '../mail/background.js';
import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { and, coupons, eq, events, inArray, ne, organisations, registrations, sql, ticketTypes, type Db } from '@everyevent/db';
import {
  brandingSchema,
  earlyBirdSchema,
  formQuestionSchema,
  paymentSettingsSchema,
  ticketDesignSchema,
  couponDiscounts,
  type CouponCheckResult,
  type PublicEventDto,
  type RegisterInput,
  type RegisterResult,
  type RegistrationState,
  type TicketView,
} from '@everyevent/shared';
import { z } from 'zod';
import { CouponsService } from '../coupons/coupons.service.js';
import { DB } from '../db/db.module.js';
import { eventBrand } from '../mail/brand.js';
import { MailService } from '../mail/mail.service.js';
import { OrgUnitsService } from '../organisation/org-units.service.js';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const randomCode = (length: number) => Array.from(randomBytes(length), (b) => ALPHABET[b % ALPHABET.length]).join('');

const when = (d: Date | null) =>
  d
    ? new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos' }).format(d)
    : 'date to be confirmed';

@Injectable()
export class PublicService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly mail: MailService,
    private readonly units: OrgUnitsService,
    private readonly coupons: CouponsService,
  ) {}

  /** Tells the form whether a code works, so it can show the new total before anyone pays. */
  async checkCoupon(orgSlug: string, eventSlug: string, code: string): Promise<CouponCheckResult> {
    const { event: e, org } = await this.load(orgSlug, eventSlug);
    if (e.type !== 'paid') throw new BadRequestException({ message: 'This event is free, so no code is needed.', fieldErrors: { coupon: 'This event is free, so no code is needed.' } });
    if (!e.acceptCoupons) throw new BadRequestException({ message: 'This event does not take discount codes.', fieldErrors: { coupon: 'This event does not take discount codes.' } });
    const c = await this.coupons.validate(this.db, org.id, e.id, code);
    return { code: c.code, kind: c.kind, value: c.value };
  }

  /** A live event by its public link. Drafts do not exist as far as the public is concerned. */
  private async load(orgSlug: string, eventSlug: string) {
    const [row] = await this.db
      .select({ event: events, org: organisations })
      .from(events)
      .innerJoin(organisations, eq(organisations.id, events.organisationId))
      .where(and(eq(organisations.slug, orgSlug), eq(events.slug, eventSlug), ne(events.status, 'draft')))
      .limit(1);
    if (!row) throw new NotFoundException({ message: 'We could not find that event.' });
    return row;
  }

  private async counts(eventId: string) {
    const rows = await this.db
      .select({ ticketTypeId: registrations.ticketTypeId })
      .from(registrations)
      .where(and(eq(registrations.eventId, eventId), ne(registrations.status, 'cancelled')));
    const byType = new Map<string, number>();
    for (const r of rows) if (r.ticketTypeId) byType.set(r.ticketTypeId, (byType.get(r.ticketTypeId) ?? 0) + 1);
    return { total: rows.length, byType };
  }

  private stateOf(e: typeof events.$inferSelect, total: number): RegistrationState {
    const now = new Date();
    if (e.status === 'cancelled') return 'cancelled';
    if (e.status === 'ended' || (e.endsAt ?? e.startsAt ?? new Date(8.64e15)) < now) return 'ended';
    if (e.status === 'paused') return 'paused';
    if (e.registrationOpensAt && e.registrationOpensAt > now) return 'not-open';
    if (e.registrationClosesAt && e.registrationClosesAt < now) return 'closed';
    if (e.capacity !== null && total >= e.capacity) return 'full';
    return 'open';
  }

  private earlyBirdNow(e: typeof events.$inferSelect) {
    const eb = earlyBirdSchema.parse(e.earlyBird ?? {});
    return eb.enabled && eb.endsAt && new Date(eb.endsAt) > new Date() ? { priceKobo: eb.priceKobo, endsAt: eb.endsAt } : null;
  }

  async getEvent(orgSlug: string, eventSlug: string): Promise<PublicEventDto> {
    const { event: e, org } = await this.load(orgSlug, eventSlug);
    const tickets = await this.db.select().from(ticketTypes).where(eq(ticketTypes.eventId, e.id)).orderBy(ticketTypes.sortOrder);
    const { total, byType } = await this.counts(e.id);
    const early = this.earlyBirdNow(e);
    return {
      id: e.id,
      orgName: org.name,
      orgSlug: org.slug,
      slug: e.slug,
      type: e.type,
      title: e.title,
      category: e.category,
      description: e.description,
      hostedBy: e.hostedBy,
      branding: brandingSchema.parse(e.branding ?? {}),
      startsAt: e.startsAt?.toISOString() ?? null,
      endsAt: e.endsAt?.toISOString() ?? null,
      online: e.online,
      venue: e.venue,
      address: e.address,
      mapLink: e.mapLink,
      state: this.stateOf(e, total),
      capacity: e.capacity,
      spacesLeft: e.capacity === null ? null : Math.max(0, e.capacity - total),
      groupRegistration: e.groupRegistration,
      formQuestions: z.array(formQuestionSchema).catch([]).parse(e.formQuestions),
      ticketTypes: tickets.map((t, i) => ({
        id: t.id,
        name: t.name,
        priceKobo: i === 0 && early ? early.priceKobo : t.priceKobo,
        soldOut: t.limit !== null && (byType.get(t.id) ?? 0) >= t.limit,
      })),
      earlyBird: early,
      acceptCoupons: e.type === 'paid' && e.acceptCoupons,
      paymentReady: e.type === 'free' || paymentSettingsSchema.safeParse(org.payment).success,
      churches: await this.units.churches(org.id),
    };
  }

  async register(orgSlug: string, eventSlug: string, input: RegisterInput): Promise<RegisterResult> {
    const { event: e, org } = await this.load(orgSlug, eventSlug);
    const bank = paymentSettingsSchema.safeParse(org.payment);
    if (e.type === 'paid' && !bank.success) {
      throw new ConflictException({ message: 'This church has not finished setting up payment yet. Please try again later.', code: 'payment-not-ready' });
    }
    const tickets = await this.db.select().from(ticketTypes).where(eq(ticketTypes.eventId, e.id)).orderBy(ticketTypes.sortOrder);
    const early = this.earlyBirdNow(e);
    const priceOf = (id?: string) => {
      const index = tickets.findIndex((t) => t.id === id);
      const t = tickets[index];
      return t ? { t, price: index === 0 && early ? early.priceKobo : t.priceKobo } : null;
    };

    if (e.type === 'paid') {
      const people = [input.leader, ...input.members];
      if (people.some((p) => !priceOf(p.ticketTypeId))) {
        throw new BadRequestException({ message: 'Choose a ticket type for everyone.', fieldErrors: { ticketTypeId: 'Choose a ticket type.' } });
      }
    }
    for (const q of z.array(formQuestionSchema).catch([]).parse(e.formQuestions)) {
      if (q.required && !(input.leader.answers[q.id] ?? '').trim()) {
        throw new BadRequestException({ message: 'Check the highlighted fields.', fieldErrors: { [`answers.${q.id}`]: 'This question is required.' } });
      }
    }
    if (input.sendTo === 'each' && input.members.some((m) => !m.email)) {
      throw new BadRequestException({ message: 'Add an email for each person, or choose to send all tickets to you.', fieldErrors: { sendTo: 'Add each person’s email.' } });
    }

    // A church picked from the list brings its own zone and district. Typed ones are kept as written.
    let churchId: string | null = null;
    if (input.leader.churchId) {
      const picked = await this.units.resolve(org.id, input.leader.churchId);
      if (!picked) throw new BadRequestException({ message: 'Pick your church from the list.', fieldErrors: { church: 'Pick your church from the list.' } });
      churchId = picked.id;
      input.leader.church = picked.name;
      input.leader.zone = picked.zone;
      input.leader.district = picked.district;
    }

    const groupId = crypto.randomUUID();
    const reference = e.type === 'paid' ? `EE-${randomCode(5)}` : null;
    const people = [
      { ...input.leader, isLeader: true },
      ...input.members.map((m) => ({ ...m, email: m.email ?? input.leader.email, phone: input.leader.phone, church: input.leader.church, zone: input.leader.zone, district: input.leader.district, answers: {} as Record<string, string>, isLeader: false })),
    ];

    const created = await this.db.transaction(async (tx) => {
      // Lock the event row so two people registering for the last space cannot both get it.
      await tx.execute(sql`select id from events where id = ${e.id} for update`);
      const [{ n }] = (await tx
        .select({ n: sql<number>`count(*)`.mapWith(Number) })
        .from(registrations)
        .where(and(eq(registrations.eventId, e.id), ne(registrations.status, 'cancelled')))) as [{ n: number }];
      if (e.capacity !== null && n + people.length > e.capacity) {
        throw new ConflictException({
          message:
            e.capacity - n <= 0
              ? 'This event just filled up.'
              : `Only ${e.capacity - n} ${e.capacity - n === 1 ? 'space is' : 'spaces are'} left, and you asked for ${people.length}.`,
          code: 'full',
          spacesLeft: Math.max(0, e.capacity - n),
        });
      }
      const [dupe] = await tx
        .select({ code: registrations.code })
        .from(registrations)
        .where(and(eq(registrations.eventId, e.id), eq(registrations.email, input.leader.email), ne(registrations.status, 'cancelled')))
        .limit(1);
      if (dupe) throw new ConflictException({ message: 'You are already registered for this event.', code: 'already', ticketCode: dupe.code, name: input.leader.name });

      // The code is checked again here, with its row locked, so the last use cannot be taken twice.
      const coupon = e.type === 'paid' && e.acceptCoupons && input.coupon ? await this.coupons.validate(tx, org.id, e.id, input.coupon, true) : null;
      const prices = people.map((p) => (e.type === 'paid' ? (priceOf(p.ticketTypeId)?.price ?? 0) : 0));
      const discounts = coupon ? couponDiscounts(coupon, prices) : prices.map(() => 0);
      // A code that takes the whole price off needs no transfer, so those tickets are confirmed straight away.
      const needsPayment = e.type === 'paid' && prices.reduce((n, v, i) => n + v - (discounts[i] ?? 0), 0) > 0;
      if (coupon) await tx.update(coupons).set({ uses: sql`${coupons.uses} + 1` }).where(eq(coupons.id, coupon.id));

      const rows: { code: string; name: string; type: string; email: string }[] = [];
      let total = 0;
      for (const [i, p] of people.entries()) {
        const priced = priceOf(p.ticketTypeId);
        const amountKobo = (prices[i] ?? 0) - (discounts[i] ?? 0);
        total += amountKobo;
        const code = `EE-TKT-${randomCode(6)}`;
        await tx.insert(registrations).values({
          eventId: e.id,
          ticketTypeId: priced?.t.id ?? null,
          groupId,
          churchId,
          isLeader: p.isLeader,
          code,
          name: p.name,
          email: p.email,
          phone: p.phone,
          church: p.church,
          zone: p.zone,
          district: p.district,
          answers: p.answers,
          status: needsPayment ? 'pending_transfer' : 'confirmed',
          amountKobo,
          couponId: coupon?.id ?? null,
          discountKobo: discounts[i] ?? 0,
          reference: needsPayment ? reference : null,
        });
        rows.push({ code, name: p.name, type: priced?.t.name ?? 'General', email: p.email });
      }
      return { rows, total, needsPayment };
    });

    // Tickets go to the leader, or to each person, once the registration is safely saved.
    const paid = created.needsPayment;
    const date = when(e.startsAt);
    const brand = eventBrand(e, org.name);
    if (input.sendTo === 'each') {
      for (const r of created.rows) background(this.mail.sendTickets(r.email, { name: r.name, eventTitle: e.title, when: date, tickets: [r], paid, reference, brand }));
    } else {
      background(this.mail.sendTickets(input.leader.email, { name: input.leader.name, eventTitle: e.title, when: date, tickets: created.rows, paid, reference, brand }));
    }

    return {
      groupId,
      status: paid ? 'pending_transfer' : 'confirmed',
      amountKobo: created.total,
      reference: paid ? reference : null,
      tickets: created.rows.map(({ code, name, type }) => ({ code, name, type })),
      bank: paid && bank.success ? bank.data : null,
    };
  }

  async getTicket(code: string): Promise<TicketView> {
    const [row] = await this.db
      .select({ r: registrations, e: events, org: organisations, t: ticketTypes })
      .from(registrations)
      .innerJoin(events, eq(events.id, registrations.eventId))
      .innerJoin(organisations, eq(organisations.id, events.organisationId))
      .leftJoin(ticketTypes, eq(ticketTypes.id, registrations.ticketTypeId))
      .where(eq(registrations.code, code.toUpperCase()))
      .limit(1);
    if (!row) throw new NotFoundException({ message: 'We could not find that ticket.' });
    const { r, e, org, t } = row;
    const status: TicketView['status'] =
      r.status === 'cancelled' || e.status === 'cancelled' ? 'cancelled' : r.status === 'pending_transfer' || r.status === 'payment_failed' ? 'pending' : r.checkedInAt ? 'used' : 'valid';
    return {
      code: r.code,
      holder: r.name,
      type: t?.name ?? 'General',
      status,
      checkedInAt: r.checkedInAt?.toISOString() ?? null,
      amountKobo: r.amountKobo,
      reference: r.reference,
      branding: brandingSchema.parse(e.branding ?? {}),
      event: { title: e.title, startsAt: e.startsAt?.toISOString() ?? null, endsAt: e.endsAt?.toISOString() ?? null, online: e.online, venue: e.venue, address: e.address, hostedBy: e.hostedBy, orgSlug: org.slug, slug: e.slug },
      ticketDesign: ticketDesignSchema.parse(e.ticketDesign ?? {}),
      church: r.church,
    };
  }

  /** Emails every ticket for this address. The answer is always the same, so it cannot be used to check who is registered. */
  async findTickets(email: string, eventId?: string) {
    const rows = await this.db
      .select({ code: registrations.code, name: registrations.name, event: events.title })
      .from(registrations)
      .innerJoin(events, eq(events.id, registrations.eventId))
      .where(and(eq(registrations.email, email), ne(registrations.status, 'cancelled'), eventId ? eq(registrations.eventId, eventId) : sql`true`));
    if (rows.length > 0) background(this.mail.sendFindTicket(email, rows));
  }

  /** The events a visitor can search for tickets in: only live ones. */
  async publicEvents(ids: string[]) {
    if (ids.length === 0) return [];
    return this.db.select({ id: events.id, title: events.title }).from(events).where(and(inArray(events.id, ids), ne(events.status, 'draft')));
  }
}
