import { BadRequestException, Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { couponInputSchema } from '@everyevent/shared';
import { z } from 'zod';
import { requireOrg } from '../auth/org-access.js';
import { SessionGuard, type AuthedRequest } from '../auth/session.guard.js';
import { CouponsService } from './coupons.service.js';

@Controller('coupons')
@UseGuards(SessionGuard)
export class CouponsController {
  constructor(private readonly service: CouponsService) {}

  @Get()
  list(@Req() req: AuthedRequest) {
    return this.service.list(requireOrg(req, 'payments.read'));
  }

  @Post()
  @HttpCode(204)
  async create(@Req() req: AuthedRequest, @Body() body: unknown) {
    const orgId = requireOrg(req, 'events.write');
    const parsed = couponInputSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
      throw new BadRequestException({ message: 'Check the highlighted fields.', fieldErrors });
    }
    await this.service.create(orgId, parsed.data);
  }

  @Patch(':id')
  @HttpCode(204)
  async setActive(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    const orgId = requireOrg(req, 'events.write');
    const parsed = z.object({ active: z.boolean() }).safeParse(body);
    if (!parsed.success) throw new BadRequestException({ message: 'Say whether the coupon should be on or off.' });
    await this.service.setActive(orgId, id, parsed.data.active);
  }
}
