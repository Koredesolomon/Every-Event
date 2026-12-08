import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq, events, orgUnits, registrations, sql, type Db } from '@everyevent/db';
import type { OrgUnit, OrgUnitKind, PublicChurch } from '@everyevent/shared';
import { DB } from '../db/db.module.js';

const PARENT_KIND: Record<OrgUnitKind, OrgUnitKind | null> = { district: null, zone: 'district', church: 'zone' };

@Injectable()
export class OrgUnitsService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async list(orgId: string): Promise<OrgUnit[]> {
    const units = await this.db.select().from(orgUnits).where(eq(orgUnits.organisationId, orgId)).orderBy(orgUnits.name);
    const counts = await this.db
      .select({ churchId: registrations.churchId, n: sql<number>`count(*)`.mapWith(Number) })
      .from(registrations)
      .innerJoin(events, eq(events.id, registrations.eventId))
      .where(and(eq(events.organisationId, orgId), sql`${registrations.churchId} is not null`, sql`${registrations.status} <> 'cancelled'`))
      .groupBy(registrations.churchId);
    const byChurch = new Map(counts.map((c) => [c.churchId, c.n]));
    const people = (id: string): number => {
      const unit = units.find((u) => u.id === id)!;
      if (unit.kind === 'church') return byChurch.get(id) ?? 0;
      return units.filter((u) => u.parentId === id).reduce((n, child) => n + people(child.id), 0);
    };
    return units.map((u) => ({ id: u.id, kind: u.kind, name: u.name, parentId: u.parentId, people: people(u.id) }));
  }

  private async checkParent(orgId: string, kind: OrgUnitKind, parentId: string | null) {
    const wanted = PARENT_KIND[kind];
    if (!wanted) {
      if (parentId) throw new BadRequestException({ message: 'A district sits at the top, with nothing above it.' });
      return;
    }
    if (!parentId) throw new BadRequestException({ message: `A ${kind} belongs under a ${wanted}. Choose one.` });
    const [parent] = await this.db.select().from(orgUnits).where(and(eq(orgUnits.id, parentId), eq(orgUnits.organisationId, orgId))).limit(1);
    if (!parent || parent.kind !== wanted) throw new BadRequestException({ message: `A ${kind} belongs under a ${wanted}.` });
  }

  async create(orgId: string, input: { kind: OrgUnitKind; name: string; parentId: string | null }) {
    await this.checkParent(orgId, input.kind, input.parentId);
    const [row] = await this.db.insert(orgUnits).values({ organisationId: orgId, ...input }).returning();
    return row!;
  }

  async rename(orgId: string, id: string, name: string) {
    const done = await this.db.update(orgUnits).set({ name }).where(and(eq(orgUnits.id, id), eq(orgUnits.organisationId, orgId))).returning({ id: orgUnits.id });
    if (!done.length) throw new NotFoundException({ message: 'We could not find that.' });
  }

  async remove(orgId: string, id: string) {
    const kids = await this.db.select({ id: orgUnits.id }).from(orgUnits).where(and(eq(orgUnits.parentId, id), eq(orgUnits.organisationId, orgId))).limit(1);
    if (kids.length) throw new ConflictException({ message: 'Remove or move what is inside it first.' });
    const done = await this.db.delete(orgUnits).where(and(eq(orgUnits.id, id), eq(orgUnits.organisationId, orgId))).returning({ id: orgUnits.id });
    if (!done.length) throw new NotFoundException({ message: 'We could not find that.' });
  }

  /** Builds the tree from lines of district, zone, church. Existing names are reused, so importing twice does not double anything. */
  async import(orgId: string, rows: { district: string; zone: string; church: string }[]) {
    const existing = await this.db.select().from(orgUnits).where(eq(orgUnits.organisationId, orgId));
    const find = (kind: OrgUnitKind, name: string, parentId: string | null) =>
      existing.find((u) => u.kind === kind && u.parentId === parentId && u.name.toLowerCase() === name.toLowerCase());
    let added = 0;
    await this.db.transaction(async (tx) => {
      const ensure = async (kind: OrgUnitKind, name: string, parentId: string | null) => {
        const found = find(kind, name, parentId);
        if (found) return found.id;
        const [row] = await tx.insert(orgUnits).values({ organisationId: orgId, kind, name, parentId }).returning();
        existing.push(row!);
        added += 1;
        return row!.id;
      };
      for (const r of rows) {
        // A church needs a zone and a zone needs a district. Blank ones are filled with a plain placeholder, which can be renamed.
        const districtId = await ensure('district', r.district || 'Main district', null);
        const zoneId = await ensure('zone', r.zone || 'Main zone', districtId);
        await ensure('church', r.church, zoneId);
      }
    });
    return { added };
  }

  /** The churches the public registration form can pick from, each with its zone and district. */
  async churches(orgId: string): Promise<PublicChurch[]> {
    const units = await this.db.select().from(orgUnits).where(eq(orgUnits.organisationId, orgId));
    const byId = new Map(units.map((u) => [u.id, u]));
    return units
      .filter((u) => u.kind === 'church')
      .map((c) => {
        const zone = c.parentId ? byId.get(c.parentId) : undefined;
        const district = zone?.parentId ? byId.get(zone.parentId) : undefined;
        return { id: c.id, name: c.name, zone: zone?.name ?? '', district: district?.name ?? '' };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Looks a church up for a registration, so zone and district come from the list and cannot be faked. */
  async resolve(orgId: string, churchId: string): Promise<PublicChurch | null> {
    return (await this.churches(orgId)).find((c) => c.id === churchId) ?? null;
  }
}
