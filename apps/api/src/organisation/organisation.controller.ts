import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Inject, Param, ParseUUIDPipe, Patch, Post, Put, Req, UseGuards } from '@nestjs/common';
import { eq, organisations, type Db } from '@everyevent/db';
import { brandKitSchema, DEFAULT_BRAND_KIT, orgImportSchema, orgProfileSchema, orgUnitCreateSchema, orgUnitRenameSchema, paymentSettingsSchema } from '@everyevent/shared';
import { memberOrg, requireOrg } from '../auth/org-access.js';
import { SessionGuard, type AuthedRequest } from '../auth/session.guard.js';
import { DB } from '../db/db.module.js';
import { OrgUnitsService } from './org-units.service.js';

/** Settings for the signed-in person's organisation. Only owners change these. */
@Controller('organisation')
@UseGuards(SessionGuard)
export class OrganisationController {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly units: OrgUnitsService,
  ) {}

  @Get('payment')
  async payment(@Req() req: AuthedRequest) {
    const [row] = await this.db.select({ payment: organisations.payment }).from(organisations).where(eq(organisations.id, requireOrg(req, 'payments.read'))).limit(1);
    const parsed = paymentSettingsSchema.safeParse(row?.payment);
    return parsed.success ? parsed.data : { bankName: '', accountName: '', accountNumber: '' };
  }

  @Put('payment')
  async setPayment(@Req() req: AuthedRequest, @Body() body: unknown) {
    const parsed = paymentSettingsSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
      throw new BadRequestException({ message: 'Check the highlighted fields.', fieldErrors });
    }
    await this.db.update(organisations).set({ payment: parsed.data }).where(eq(organisations.id, requireOrg(req, 'settings.manage')));
    return parsed.data;
  }

  @Get('profile')
  async profile(@Req() req: AuthedRequest) {
    const [row] = await this.db.select({ name: organisations.name, profile: organisations.profile }).from(organisations).where(eq(organisations.id, memberOrg(req))).limit(1);
    const p = (row?.profile ?? {}) as { contactEmail?: string; phone?: string; address?: string };
    return { name: row?.name ?? '', contactEmail: p.contactEmail ?? '', phone: p.phone ?? '', address: p.address ?? '' };
  }

  @Put('profile')
  async setProfile(@Req() req: AuthedRequest, @Body() body: unknown) {
    const orgId = requireOrg(req, 'settings.manage');
    const parsed = orgProfileSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
      throw new BadRequestException({ message: 'Check the highlighted fields.', fieldErrors });
    }
    const { name, ...rest } = parsed.data;
    // Keep the brand kit, which lives beside these fields.
    const [row] = await this.db.select({ profile: organisations.profile }).from(organisations).where(eq(organisations.id, orgId)).limit(1);
    const existing = (row?.profile ?? {}) as { brand?: unknown };
    await this.db.update(organisations).set({ name, profile: { ...rest, brand: existing.brand } }).where(eq(organisations.id, orgId));
    return parsed.data;
  }

  @Get('brand-kit')
  async brandKit(@Req() req: AuthedRequest) {
    const [row] = await this.db.select({ profile: organisations.profile }).from(organisations).where(eq(organisations.id, memberOrg(req))).limit(1);
    const parsed = brandKitSchema.safeParse((row?.profile as { brand?: unknown } | null)?.brand);
    return parsed.success ? parsed.data : DEFAULT_BRAND_KIT;
  }

  @Put('brand-kit')
  async setBrandKit(@Req() req: AuthedRequest, @Body() body: unknown) {
    const orgId = requireOrg(req, 'settings.manage');
    const parsed = brandKitSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
      throw new BadRequestException({ message: 'Check the highlighted fields.', fieldErrors });
    }
    const [row] = await this.db.select({ profile: organisations.profile }).from(organisations).where(eq(organisations.id, orgId)).limit(1);
    await this.db.update(organisations).set({ profile: { ...((row?.profile ?? {}) as object), brand: parsed.data } }).where(eq(organisations.id, orgId));
    return parsed.data;
  }

  @Get('units')
  list(@Req() req: AuthedRequest) {
    return this.units.list(memberOrg(req));
  }

  @Post('units')
  create(@Req() req: AuthedRequest, @Body() body: unknown) {
    const parsed = orgUnitCreateSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException({ message: parsed.error.issues[0]?.message ?? 'Check the details.' });
    return this.units.create(requireOrg(req, 'hierarchy.manage'), parsed.data);
  }

  @Patch('units/:id')
  @HttpCode(204)
  async rename(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    const parsed = orgUnitRenameSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException({ message: parsed.error.issues[0]?.message ?? 'Enter a name.' });
    await this.units.rename(requireOrg(req, 'hierarchy.manage'), id, parsed.data.name);
  }

  @Delete('units/:id')
  @HttpCode(204)
  async remove(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    await this.units.remove(requireOrg(req, 'hierarchy.manage'), id);
  }

  @Post('units/import')
  import(@Req() req: AuthedRequest, @Body() body: unknown) {
    const parsed = orgImportSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException({ message: parsed.error.issues[0]?.message ?? 'We could not read that list.' });
    return this.units.import(requireOrg(req, 'hierarchy.manage'), parsed.data.rows);
  }
}
