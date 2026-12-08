import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq, events, ne, orgUnits, registrations, ticketTypes, type Db } from '@everyevent/db';
import type { EventReport, HierarchyReport, HierarchyRow } from '@everyevent/shared';
import { DB } from '../db/db.module.js';
import { RegistrationsService } from '../registrations/registrations.service.js';

const rate = (came: number, of: number) => (of === 0 ? 0 : Math.round((came / of) * 100));

@Injectable()
export class ReportsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly registrationsService: RegistrationsService,
  ) {}

  private async eventOf(orgId: string, id: string) {
    const [e] = await this.db.select().from(events).where(and(eq(events.id, id), eq(events.organisationId, orgId))).limit(1);
    if (!e) throw new NotFoundException({ message: 'We could not find that event.' });
    return e;
  }

  private people(eventId: string) {
    return this.db
      .select({ r: registrations, t: ticketTypes })
      .from(registrations)
      .leftJoin(ticketTypes, eq(ticketTypes.id, registrations.ticketTypeId))
      .where(and(eq(registrations.eventId, eventId), ne(registrations.status, 'cancelled')));
  }

  async event(orgId: string, id: string): Promise<EventReport> {
    const e = await this.eventOf(orgId, id);
    const all = await this.people(id);
    const confirmed = all.filter(({ r }) => r.status === 'confirmed');
    const came = confirmed.filter(({ r }) => r.checkedInAt);

    const group = <K extends string>(list: typeof confirmed, key: (x: (typeof confirmed)[number]) => K) => {
      const map = new Map<K, { confirmed: number; came: number }>();
      for (const x of list) {
        const k = key(x);
        const cur = map.get(k) ?? { confirmed: 0, came: 0 };
        cur.confirmed += 1;
        if (x.r.checkedInAt) cur.came += 1;
        map.set(k, cur);
      }
      return [...map].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.confirmed - a.confirmed);
    };

    // One bar per hour in WAT (UTC+1), from the first hour anyone arrived to the last.
    const hours = came.map(({ r }) => Math.floor((r.checkedInAt!.getTime() + 3600_000) / 3600_000));
    const timeline: EventReport['timeline'] = [];
    if (hours.length) {
      for (let h = Math.min(...hours); h <= Math.max(...hours); h++) {
        const hour = new Date(h * 3600_000).getUTCHours();
        timeline.push({ label: `${hour % 12 === 0 ? 12 : hour % 12} ${hour < 12 ? 'AM' : 'PM'}`, count: hours.filter((x) => x === h).length });
      }
    }

    return {
      event: { id: e.id, title: e.title, startsAt: e.startsAt?.toISOString() ?? null },
      confirmed: confirmed.length,
      checkedIn: came.length,
      noShows: confirmed.length - came.length,
      waiting: all.filter(({ r }) => r.status === 'pending_transfer').length,
      byTicket: group(confirmed, ({ t }) => t?.name ?? 'General'),
      timeline,
      byZone: group(confirmed, ({ r }) => r.zone || 'Not given'),
    };
  }

  /** One level of the district > zone > church tree: its children, with who registered and who came. */
  async hierarchy(orgId: string, id: string, unitId?: string): Promise<HierarchyReport> {
    const e = await this.eventOf(orgId, id);
    const units = await this.db.select().from(orgUnits).where(eq(orgUnits.organisationId, orgId));
    const byId = new Map(units.map((u) => [u.id, u]));
    const all = await this.people(id);

    // Every person counts under their church and under each level above it.
    const ancestors = (churchId: string | null): string[] => {
      const out: string[] = [];
      let cur = churchId ? byId.get(churchId) : undefined;
      while (cur) {
        out.push(cur.id);
        cur = cur.parentId ? byId.get(cur.parentId) : undefined;
      }
      return out;
    };
    const tally = new Map<string, { registered: number; checkedIn: number }>();
    let unlisted = { registered: 0, checkedIn: 0 };
    for (const { r } of all) {
      const chain = ancestors(r.churchId);
      if (chain.length === 0) {
        unlisted = { registered: unlisted.registered + 1, checkedIn: unlisted.checkedIn + (r.checkedInAt ? 1 : 0) };
        continue;
      }
      for (const uid of chain) {
        const cur = tally.get(uid) ?? { registered: 0, checkedIn: 0 };
        cur.registered += 1;
        if (r.checkedInAt) cur.checkedIn += 1;
        tally.set(uid, cur);
      }
    }

    const focus = unitId ? byId.get(unitId) : undefined;
    if (unitId && !focus) throw new NotFoundException({ message: 'We could not find that level.' });
    const path: HierarchyReport['path'] = [];
    for (let cur = focus; cur; cur = cur.parentId ? byId.get(cur.parentId) : undefined) {
      path.unshift({ id: cur.id, name: cur.name, kind: cur.kind });
    }
    const level: HierarchyReport['level'] = !focus ? 'district' : focus.kind === 'district' ? 'zone' : 'church';
    const children = units.filter((u) => (focus ? u.parentId === focus.id : u.parentId === null && u.kind === 'district'));

    const rows: HierarchyRow[] = children
      .map((u) => {
        const t = tally.get(u.id) ?? { registered: 0, checkedIn: 0 };
        return { id: u.id, name: u.name, kind: u.kind, registered: t.registered, checkedIn: t.checkedIn, noShows: t.registered - t.checkedIn, cameRate: rate(t.checkedIn, t.registered) };
      })
      .sort((a, b) => b.registered - a.registered || a.name.localeCompare(b.name));
    if (!focus && (unlisted.registered > 0 || rows.length === 0)) {
      rows.push({ id: null, name: 'Not on your list', kind: 'unlisted', registered: unlisted.registered, checkedIn: unlisted.checkedIn, noShows: unlisted.registered - unlisted.checkedIn, cameRate: rate(unlisted.checkedIn, unlisted.registered) });
    }

    const own = focus ? (tally.get(focus.id) ?? { registered: 0, checkedIn: 0 }) : { registered: all.length, checkedIn: all.filter(({ r }) => r.checkedInAt).length };
    return {
      event: { id: e.id, title: e.title },
      path,
      level,
      totals: { registered: own.registered, checkedIn: own.checkedIn, noShows: own.registered - own.checkedIn, cameRate: rate(own.checkedIn, own.registered), children: children.length },
      rows,
    };
  }

  private csvCell(v: string | number | null) {
    const s = String(v ?? '');
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  }

  private toCsv(head: string[], lines: (string | number | null)[][]) {
    return [head, ...lines].map((l) => l.map((c) => this.csvCell(c)).join(',')).join('\r\n');
  }

  async csv(orgId: string, id: string, kind: 'registrations' | 'attendance' | 'payments' | 'report', unit?: string): Promise<string> {
    if (kind === 'registrations') return this.registrationsService.csv(orgId, id);
    await this.eventOf(orgId, id);
    if (kind === 'attendance') {
      const rows = (await this.people(id)).filter(({ r }) => r.status === 'confirmed').sort((a, b) => a.r.name.localeCompare(b.r.name));
      return this.toCsv(['Name', 'Church', 'Zone', 'District', 'Ticket', 'Ticket code', 'Checked in', 'Checked in at', 'Scanned by'], rows.map(({ r, t }) => [r.name, r.church, r.zone, r.district, t?.name ?? 'General', r.code, r.checkedInAt ? 'Yes' : 'No', r.checkedInAt?.toISOString() ?? '', r.checkedInBy ?? '']));
    }
    if (kind === 'payments') {
      const rows = (await this.people(id)).filter(({ r }) => r.amountKobo > 0);
      return this.toCsv(['Name', 'Ticket', 'Method', 'Reference', 'Amount (NGN)', 'Status', 'When'], rows.map(({ r, t }) => [r.name, t?.name ?? 'General', 'Bank transfer', r.reference, r.amountKobo / 100, r.status, r.createdAt.toISOString()]));
    }
    const report = await this.hierarchy(orgId, id, unit);
    return this.toCsv([report.level === 'district' ? 'District' : report.level === 'zone' ? 'Zone' : 'Church', 'Registered', 'Checked in', 'No-shows', 'Came (%)'], report.rows.map((r) => [r.name, r.registered, r.checkedIn, r.noShows, r.cameRate]));
  }
}
