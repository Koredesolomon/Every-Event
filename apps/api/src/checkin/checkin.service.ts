import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq, events, inArray, isNull, ne, registrations, sql, ticketTypes, type Db } from '@everyevent/db';
import { formQuestionSchema, scanDetailsSchema, type CheckInEventDto, type CheckInTicket, type ScanOutcome, type ScanSyncResult } from '@everyevent/shared';
import { z } from 'zod';
import { normaliseRole, type Role } from '@everyevent/shared';
import { DB } from '../db/db.module.js';

/** Check-in staff may be limited to some events. An empty list means all of them. */
const allowed = (role: Role, eventIds: string[], id: string) => normaliseRole(role) !== 'checkin' || eventIds.length === 0 || eventIds.includes(id);

@Injectable()
export class CheckInService {
  constructor(@Inject(DB) private readonly db: Db) {}

  private async eventOf(orgId: string, id: string, role: Role, eventIds: string[]) {
    if (!allowed(role, eventIds, id)) throw new NotFoundException({ message: 'We could not find that event.' });
    const [e] = await this.db
      .select()
      .from(events)
      .where(and(eq(events.id, id), eq(events.organisationId, orgId), inArray(events.status, ['published', 'paused', 'ended'])))
      .limit(1);
    if (!e) throw new NotFoundException({ message: 'We could not find that event.' });
    return e;
  }

  async events(orgId: string, role: Role, eventIds: string[]): Promise<CheckInEventDto[]> {
    const all = await this.db
      .select()
      .from(events)
      .where(and(eq(events.organisationId, orgId), inArray(events.status, ['published', 'paused'])))
      .orderBy(events.startsAt);
    const rows = all.filter((e) => allowed(role, eventIds, e.id));
    if (rows.length === 0) return [];
    const counts = await this.db
      .select({
        eventId: registrations.eventId,
        total: sql<number>`count(*) filter (where ${registrations.status} = 'confirmed')`.mapWith(Number),
        checkedIn: sql<number>`count(${registrations.checkedInAt})`.mapWith(Number),
      })
      .from(registrations)
      .where(inArray(registrations.eventId, rows.map((r) => r.id)))
      .groupBy(registrations.eventId);
    return rows.map((e) => {
      const c = counts.find((x) => x.eventId === e.id);
      return { id: e.id, title: e.title, startsAt: e.startsAt?.toISOString() ?? null, venue: e.venue, online: e.online, total: c?.total ?? 0, checkedIn: c?.checkedIn ?? 0 };
    });
  }

  async event(orgId: string, id: string, role: Role, eventIds: string[]): Promise<CheckInEventDto> {
    const list = await this.events(orgId, role, eventIds);
    const found = list.find((e) => e.id === id);
    if (!found) throw new NotFoundException({ message: 'We could not find that event.' });
    return found;
  }

  /** The list a phone downloads, shaped by what the organiser lets staff see. */
  async list(orgId: string, id: string, role: Role, eventIds: string[]): Promise<CheckInTicket[]> {
    const e = await this.eventOf(orgId, id, role, eventIds);
    const show = scanDetailsSchema.parse(e.scanDetails ?? {});
    const questions = z.array(formQuestionSchema).catch([]).parse(e.formQuestions);
    const rows = await this.db
      .select({ r: registrations, t: ticketTypes })
      .from(registrations)
      .leftJoin(ticketTypes, eq(ticketTypes.id, registrations.ticketTypeId))
      .where(eq(registrations.eventId, id))
      .orderBy(registrations.createdAt);

    const groupSizes = new Map<string, number>();
    for (const { r } of rows) if (r.groupId) groupSizes.set(r.groupId, (groupSizes.get(r.groupId) ?? 0) + 1);
    const leaders = new Map(rows.filter(({ r }) => r.isLeader && r.groupId).map(({ r }) => [r.groupId!, r.name]));

    return rows.map(({ r, t }) => {
      const size = r.groupId ? (groupSizes.get(r.groupId) ?? 1) : 1;
      const answers = z.record(z.string(), z.string()).catch({}).parse(r.answers);
      return {
        code: r.code,
        name: r.name,
        type: t?.name ?? 'General',
        status: r.status === 'confirmed' ? 'valid' : r.status === 'cancelled' ? 'cancelled' : 'unpaid',
        church: show.church ? r.church : '',
        zone: show.church ? [r.zone, r.district].filter(Boolean).join(', ') : '',
        phone: show.contact ? r.phone : '',
        email: show.contact ? r.email : '',
        extras: show.answers ? questions.flatMap((q) => (answers[q.id] ? [{ label: q.label, value: answers[q.id]! }] : [])) : [],
        payment: show.payment ? (e.type === 'free' ? 'Free' : r.status === 'confirmed' ? 'Paid' : 'Pending transfer') : '',
        group: show.group && size > 1 ? (r.isLeader ? `Leader of ${size} people` : `In ${leaders.get(r.groupId!) ?? 'a'} group`) : '',
        checkedInAt: r.checkedInAt?.toISOString() ?? null,
        checkedInBy: r.checkedInBy,
      };
    });
  }

  /** Scans made on a phone, sent when it has signal. The first scan of a ticket wins; later ones come back as duplicates. */
  async scans(orgId: string, id: string, role: Role, eventIds: string[], who: string, scans: { code: string; at: string }[]): Promise<ScanSyncResult> {
    await this.eventOf(orgId, id, role, eventIds);
    const results: ScanOutcome[] = [];
    const now = Date.now();
    for (const scan of scans) {
      const code = scan.code.toUpperCase();
      const [row] = await this.db
        .select({ r: registrations, e: events })
        .from(registrations)
        .innerJoin(events, eq(events.id, registrations.eventId))
        .where(and(eq(registrations.code, code), eq(events.organisationId, orgId)))
        .limit(1);
      if (!row) {
        results.push({ code, result: 'unknown' });
        continue;
      }
      const { r } = row;
      if (r.eventId !== id) results.push({ code, result: 'wrong-event', name: r.name });
      else if (r.status === 'cancelled') results.push({ code, result: 'cancelled', name: r.name });
      else if (r.status !== 'confirmed') results.push({ code, result: 'unpaid', name: r.name });
      else {
        // The update only matches an un-scanned ticket, so two phones scanning at once cannot both win.
        const at = new Date(Math.min(new Date(scan.at).getTime(), now));
        const won = await this.db
          .update(registrations)
          .set({ checkedInAt: at, checkedInBy: who })
          .where(and(eq(registrations.id, r.id), isNull(registrations.checkedInAt), ne(registrations.status, 'cancelled')))
          .returning({ id: registrations.id });
        if (won.length) results.push({ code, result: 'ok' });
        else {
          const [fresh] = await this.db.select({ at: registrations.checkedInAt, by: registrations.checkedInBy }).from(registrations).where(eq(registrations.id, r.id)).limit(1);
          results.push({ code, result: 'duplicate', name: r.name, at: fresh?.at?.toISOString() ?? scan.at, by: fresh?.by ?? null });
        }
      }
    }
    const [{ n }] = (await this.db
      .select({ n: sql<number>`count(${registrations.checkedInAt})`.mapWith(Number) })
      .from(registrations)
      .where(eq(registrations.eventId, id))) as [{ n: number }];
    return { results, checkedIn: n };
  }
}
