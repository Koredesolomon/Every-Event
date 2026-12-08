import { BadRequestException, Controller, Get, Param, ParseUUIDPipe, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { requireOrg } from '../auth/org-access.js';
import { SessionGuard, type AuthedRequest } from '../auth/session.guard.js';
import { ReportsService } from './reports.service.js';

const kinds = ['registrations', 'attendance', 'payments', 'report'] as const;

@Controller('events/:id')
@UseGuards(SessionGuard)
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Get('report')
  report(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.event(requireOrg(req, 'reports.read'), id);
  }

  @Get('report/where')
  where(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Query('unit') unit?: string) {
    if (unit && !/^[0-9a-f-]{36}$/i.test(unit)) throw new BadRequestException({ message: 'That level is not valid.' });
    return this.service.hierarchy(requireOrg(req, 'reports.read'), id, unit);
  }

  @Get('exports/:kind')
  async download(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Param('kind') kind: string, @Query('unit') unit: string | undefined, @Res({ passthrough: true }) reply: FastifyReply) {
    if (!(kinds as readonly string[]).includes(kind)) throw new BadRequestException({ message: 'Unknown export.' });
    const k = kind as (typeof kinds)[number];
    const orgId = requireOrg(req, k === 'registrations' ? 'registrations.read' : k === 'payments' ? 'payments.read' : 'reports.read');
    const csv = await this.service.csv(orgId, id, k, unit && /^[0-9a-f-]{36}$/i.test(unit) ? unit : undefined);
    reply.header('content-type', 'text/csv; charset=utf-8').header('content-disposition', `attachment; filename="${k}.csv"`);
    return csv;
  }
}
