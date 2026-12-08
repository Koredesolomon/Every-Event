import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { eventPatchSchema } from '@everyevent/shared';
import { z } from 'zod';
import { memberOrg, requireOrg } from '../auth/org-access.js';
import { SessionGuard, type AuthedRequest } from '../auth/session.guard.js';
import { EventsService } from './events.service.js';

function orgOf(req: AuthedRequest, write: boolean) {
  // Anyone in the organisation can look at its events. Changing them needs events.write.
  return write ? requireOrg(req, 'events.write') : memberOrg(req);
}

function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[issue.path.join('.') || 'form'] ??= issue.message;
  return out;
}

@Controller('events')
@UseGuards(SessionGuard)
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  list(@Req() req: AuthedRequest) {
    return this.events.list(orgOf(req, false));
  }

  @Post()
  create(@Req() req: AuthedRequest, @Body() body: unknown) {
    const parsed = z.object({ type: z.enum(['free', 'paid']) }).safeParse(body);
    if (!parsed.success) throw new BadRequestException({ message: 'Choose free or paid.' });
    return this.events.create(orgOf(req, true), parsed.data.type);
  }

  @Get(':id')
  get(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.events.get(orgOf(req, false), id);
  }

  @Patch(':id')
  patch(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    const parsed = eventPatchSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({ message: 'Check the highlighted fields.', fieldErrors: fieldErrors(parsed.error) });
    }
    return this.events.patch(orgOf(req, true), id, parsed.data);
  }

  @Post(':id/publish')
  publish(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.events.publish(orgOf(req, true), id);
  }

  @Post(':id/status')
  status(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    const parsed = z.object({ action: z.enum(['pause', 'resume', 'cancel']) }).safeParse(body);
    if (!parsed.success) throw new BadRequestException({ message: 'Unknown action.' });
    return this.events.setStatus(orgOf(req, true), id, parsed.data.action, req.user.id);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    await this.events.remove(orgOf(req, true), id);
  }
}
