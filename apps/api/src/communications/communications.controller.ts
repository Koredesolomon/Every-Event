import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { messageInputSchema, remindersPatchSchema } from '@everyevent/shared';
import { requireOrg } from '../auth/org-access.js';
import { SessionGuard, type AuthedRequest } from '../auth/session.guard.js';
import { CommunicationsService } from './communications.service.js';

@Controller('events/:id')
@UseGuards(SessionGuard)
export class CommunicationsController {
  constructor(private readonly service: CommunicationsService) {}

  @Get('communications')
  overview(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.overview(requireOrg(req, 'communications.manage'), id);
  }

  @Post('messages')
  create(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    const parsed = messageInputSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
      throw new BadRequestException({ message: parsed.error.issues[0]?.message ?? 'Check the message.', fieldErrors });
    }
    return this.service.create(requireOrg(req, 'communications.manage'), id, req.user.id, parsed.data);
  }

  @Delete('messages/:messageId')
  @HttpCode(204)
  async cancel(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Param('messageId', ParseUUIDPipe) messageId: string) {
    await this.service.cancelScheduled(requireOrg(req, 'communications.manage'), id, messageId);
  }

  @Patch('reminders')
  @HttpCode(204)
  async reminders(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    const parsed = remindersPatchSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException({ message: 'Choose a reminder.' });
    await this.service.setReminders(requireOrg(req, 'communications.manage'), id, parsed.data);
  }
}
