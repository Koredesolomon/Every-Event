import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { requireOrg } from '../auth/org-access.js';
import { SessionGuard, type AuthedRequest } from '../auth/session.guard.js';
import { RegistrationsService } from './registrations.service.js';

@Controller()
@UseGuards(SessionGuard)
export class RegistrationsController {
  constructor(private readonly service: RegistrationsService) {}

  @Get('events/:eventId/registrations')
  list(@Req() req: AuthedRequest, @Param('eventId', ParseUUIDPipe) eventId: string, @Query('q') q?: string, @Query('status') status?: string, @Query('page') page?: string) {
    return this.service.list(requireOrg(req, 'registrations.read'), eventId, { q, status, page: Number.parseInt(page ?? '1', 10) || 1 });
  }

  @Get('events/:eventId/registrations/export')
  async export(@Req() req: AuthedRequest, @Param('eventId', ParseUUIDPipe) eventId: string, @Res({ passthrough: true }) reply: FastifyReply) {
    const csv = await this.service.csv(requireOrg(req, 'registrations.read'), eventId);
    reply.header('content-type', 'text/csv; charset=utf-8').header('content-disposition', 'attachment; filename="registrations.csv"');
    return csv;
  }

  @Get('events/:eventId/payments')
  payments(@Req() req: AuthedRequest, @Param('eventId', ParseUUIDPipe) eventId: string, @Query('status') status?: string) {
    return this.service.payments(requireOrg(req, 'payments.read'), eventId, status);
  }

  @Get('registrations/:id')
  get(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.get(requireOrg(req, 'registrations.read'), id);
  }

  @Post('registrations/:id/confirm')
  confirm(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.confirm(requireOrg(req, 'payments.manage'), id);
  }

  @Post('registrations/:id/reject')
  reject(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.reject(requireOrg(req, 'payments.manage'), id);
  }

  @Post('registrations/:id/cancel')
  cancel(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.cancel(requireOrg(req, 'registrations.write'), id);
  }

  @Post('registrations/:id/check-in')
  checkIn(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.checkIn(requireOrg(req, 'registrations.write'), id);
  }

  @Post('registrations/:id/resend')
  @HttpCode(204)
  async resend(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    await this.service.resend(requireOrg(req, 'registrations.write'), id);
  }
}
