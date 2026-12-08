import { background } from '../mail/background.js';
import { BadRequestException, ConflictException, Inject, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { and, desc, eq, events, inArray, isNull, lte, messages, organisations, registrations, sql, type Db } from '@everyevent/db';
import { AUDIENCES, type Audience, type CommunicationsDto, type MessageDto, type MessageInput } from '@everyevent/shared';
import { DB } from '../db/db.module.js';
import { eventBrand } from '../mail/brand.js';
import { MailService } from '../mail/mail.service.js';

type Reminders = { dayBefore?: boolean; twoHours?: boolean; sent?: { dayBefore?: string; twoHours?: string } };

const HOUR = 3600_000;
const when = (d: Date | null) =>
  d ? new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos' }).format(d) : '';

@Injectable()
export class CommunicationsService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(CommunicationsService.name);
  private timer?: NodeJS.Timeout;
  private busy = false;

  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly mail: MailService,
  ) {}

  /** A once-a-minute check for scheduled messages and reminders that are due. One server is enough for now. */
  onModuleInit() {
    if (process.env.DISABLE_SCHEDULER === '1') return;
    this.timer = setInterval(() => void this.tick(), 60_000);
  }
  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async eventOf(orgId: string, id: string) {
    const [row] = await this.db
      .select({ e: events, org: organisations.name })
      .from(events)
      .innerJoin(organisations, eq(organisations.id, events.organisationId))
      .where(and(eq(events.id, id), eq(events.organisationId, orgId)))
      .limit(1);
    if (!row) throw new NotFoundException({ message: 'We could not find that event.' });
    return row;
  }

  private people(eventId: string, audience: Audience | 'everyone') {
    const conds = [eq(registrations.eventId, eventId)];
    if (audience === 'confirmed') conds.push(eq(registrations.status, 'confirmed'));
    if (audience === 'pending') conds.push(inArray(registrations.status, ['pending_transfer', 'payment_failed']));
    if (audience === 'checked-in') conds.push(sql`${registrations.checkedInAt} is not null`);
    if (audience === 'not-checked-in') conds.push(eq(registrations.status, 'confirmed'), isNull(registrations.checkedInAt));
    if (audience === 'everyone') conds.push(sql`${registrations.status} <> 'cancelled'`);
    return this.db.select().from(registrations).where(and(...conds));
  }

  async overview(orgId: string, id: string): Promise<CommunicationsDto> {
    const { e } = await this.eventOf(orgId, id);
    const audiences = {} as Record<Audience, number>;
    for (const a of AUDIENCES) audiences[a] = (await this.people(id, a)).length;
    const rows = await this.db.select().from(messages).where(eq(messages.eventId, id)).orderBy(desc(messages.createdAt)).limit(50);
    const r = (e.reminders ?? {}) as Reminders;
    return {
      audiences,
      messages: rows.map(toDto),
      reminders: {
        dayBefore: { on: r.dayBefore ?? false, sentAt: r.sent?.dayBefore ?? null },
        twoHours: { on: r.twoHours ?? false, sentAt: r.sent?.twoHours ?? null },
      },
    };
  }

  async create(orgId: string, id: string, userId: string, input: MessageInput): Promise<MessageDto> {
    await this.eventOf(orgId, id);
    const at = input.scheduleAt ? new Date(input.scheduleAt) : null;
    if (at && at.getTime() < Date.now() + 60_000) throw new BadRequestException({ message: 'Choose a time at least a minute from now, or send it now.' });
    const recipients = await this.people(id, input.audience);
    if (recipients.length === 0) throw new BadRequestException({ message: 'No one is in that group yet, so there is no one to send to.' });
    const [row] = await this.db
      .insert(messages)
      .values({ eventId: id, kind: 'manual', audience: input.audience, subject: input.subject, body: input.body, scheduledFor: at, recipientCount: recipients.length, createdBy: userId })
      .returning();
    if (!at) background(this.deliver(row!.id));
    return toDto(row!);
  }

  async cancelScheduled(orgId: string, id: string, messageId: string) {
    await this.eventOf(orgId, id);
    const gone = await this.db
      .delete(messages)
      .where(and(eq(messages.id, messageId), eq(messages.eventId, id), isNull(messages.sentAt)))
      .returning({ id: messages.id });
    if (!gone.length) throw new ConflictException({ message: 'Only a message that has not gone out yet can be cancelled.' });
  }

  async setReminders(orgId: string, id: string, patch: { dayBefore?: boolean; twoHours?: boolean }) {
    const { e } = await this.eventOf(orgId, id);
    const current = (e.reminders ?? {}) as Reminders;
    await this.db.update(events).set({ reminders: { ...current, ...patch } }).where(eq(events.id, id));
  }

  /** Sends one stored message to everyone in its audience. Marks it sent only when the loop has finished. */
  async deliver(messageId: string) {
    // Claiming the row first means two ticks can never send the same message twice.
    const [claimed] = await this.db
      .update(messages)
      .set({ scheduledFor: null, sentAt: new Date() })
      .where(and(eq(messages.id, messageId), isNull(messages.sentAt)))
      .returning();
    if (!claimed) return;
    const [row] = await this.db
      .select({ e: events, org: organisations.name })
      .from(events)
      .innerJoin(organisations, eq(organisations.id, events.organisationId))
      .where(eq(events.id, claimed.eventId))
      .limit(1);
    if (!row) return;
    const brand = eventBrand(row.e, row.org);
    const recipients = await this.people(claimed.eventId, claimed.kind === 'cancelled' ? 'everyone' : (claimed.audience as Audience));
    for (const r of recipients) {
      if (claimed.kind === 'cancelled') {
        await this.mail.sendEventCancelled(r.email, { name: r.name.split(/\s+/)[0] ?? r.name, eventTitle: row.e.title, paid: row.e.type === 'paid', brand });
      } else {
        const hasTicket = r.status === 'confirmed';
        await this.mail.sendEventMessage(r.email, { subject: claimed.subject, greetingName: r.name.split(/\s+/)[0] ?? r.name, body: claimed.body, eventTitle: `${row.e.title}${row.e.startsAt ? `, ${when(row.e.startsAt)}` : ''}`, ticketCode: hasTicket ? r.code : undefined, brand });
      }
    }
    await this.db.update(messages).set({ recipientCount: recipients.length }).where(eq(messages.id, messageId));
  }

  /** Cancelling an event tells everyone who registered. */
  async announceCancellation(eventId: string, userId: string | null) {
    const [row] = await this.db.select({ e: events }).from(events).where(eq(events.id, eventId)).limit(1);
    if (!row) return;
    const count = (await this.people(eventId, 'everyone')).length;
    if (count === 0) return;
    const [msg] = await this.db
      .insert(messages)
      .values({ eventId, kind: 'cancelled', audience: 'everyone', subject: `${row.e.title} has been cancelled`, body: 'Cancellation notice', recipientCount: count, createdBy: userId })
      .returning();
    background(this.deliver(msg!.id));
  }

  private async tick() {
    if (this.busy) return;
    this.busy = true;
    try {
      const due = await this.db.select({ id: messages.id }).from(messages).where(and(isNull(messages.sentAt), lte(messages.scheduledFor, new Date())));
      for (const m of due) await this.deliver(m.id);
      await this.sendReminders();
    } catch (error) {
      this.log.error(`Scheduler tick failed: ${(error as Error).message}`);
    } finally {
      this.busy = false;
    }
  }

  /** "1 day before" and "2 hours before", for events that switched them on. Each goes out once. */
  private async sendReminders() {
    const now = Date.now();
    const soon = await this.db
      .select({ e: events })
      .from(events)
      .where(and(eq(events.status, 'published'), sql`${events.startsAt} is not null`, sql`${events.startsAt} > now()`, sql`${events.startsAt} < now() + interval '25 hours'`));
    for (const { e } of soon) {
      const r = (e.reminders ?? {}) as Reminders;
      const start = e.startsAt!.getTime();
      const marks: { key: 'dayBefore' | 'twoHours'; ahead: number; subject: string; body: string }[] = [
        { key: 'dayBefore', ahead: 24 * HOUR, subject: `Tomorrow: ${e.title}`, body: `A reminder that ${e.title} starts tomorrow. Please bring your ticket on your phone.` },
        { key: 'twoHours', ahead: 2 * HOUR, subject: `Today: ${e.title}`, body: `${e.title} starts in about 2 hours. Please have your ticket ready on your phone.` },
      ];
      for (const m of marks) {
        if (!r[m.key] || r.sent?.[m.key] || start - now > m.ahead) continue;
        const current = (await this.db.select({ r: events.reminders }).from(events).where(eq(events.id, e.id)).limit(1))[0]?.r as Reminders | undefined;
        await this.db.update(events).set({ reminders: { ...current, sent: { ...current?.sent, [m.key]: new Date().toISOString() } } }).where(eq(events.id, e.id));
        const count = (await this.people(e.id, 'confirmed')).length;
        if (count === 0) continue;
        const [msg] = await this.db
          .insert(messages)
          .values({ eventId: e.id, kind: 'reminder', audience: 'confirmed', subject: m.subject, body: m.body, recipientCount: count })
          .returning();
        await this.deliver(msg!.id);
      }
    }
  }
}

function toDto(m: typeof messages.$inferSelect): MessageDto {
  return {
    id: m.id,
    kind: m.kind,
    audience: m.audience,
    subject: m.subject,
    recipientCount: m.recipientCount,
    sentAt: m.sentAt?.toISOString() ?? null,
    scheduledFor: m.scheduledFor?.toISOString() ?? null,
    createdAt: m.createdAt.toISOString(),
  };
}
