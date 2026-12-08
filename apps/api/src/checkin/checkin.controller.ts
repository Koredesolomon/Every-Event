import { BadRequestException, Body, Controller, Get, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { scansSchema } from '@everyevent/shared';
import { requireOrg } from '../auth/org-access.js';
import { SessionGuard, type AuthedRequest } from '../auth/session.guard.js';
import { CheckInService } from './checkin.service.js';

/** For owners, admins and check-in staff. Check-in staff only see the events they were invited to. */
@Controller('checkin')
@UseGuards(SessionGuard)
export class CheckInController {
  constructor(private readonly service: CheckInService) {}

  @Get('events')
  events(@Req() req: AuthedRequest) {
    return this.service.events(requireOrg(req, 'checkin'), req.user.organisation!.role, req.user.organisation!.eventIds);
  }

  @Get('events/:id')
  event(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.event(requireOrg(req, 'checkin'), id, req.user.organisation!.role, req.user.organisation!.eventIds);
  }

  @Get('events/:id/list')
  list(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.list(requireOrg(req, 'checkin'), id, req.user.organisation!.role, req.user.organisation!.eventIds);
  }

  @Post('events/:id/scans')
  scans(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    const parsed = scansSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException({ message: 'Those scans could not be read.' });
    return this.service.scans(requireOrg(req, 'checkin'), id, req.user.organisation!.role, req.user.organisation!.eventIds, req.user.name.split(/\s+/)[0] ?? req.user.name, parsed.data.scans);
  }
}
