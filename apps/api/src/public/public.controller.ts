import { BadRequestException, Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { couponCheckSchema, findTicketSchema, registerSchema } from '@everyevent/shared';
import type { ZodError } from 'zod';
import { PublicService } from './public.service.js';

function fieldErrors(error: ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[issue.path.join('.') || 'form'] ??= issue.message;
  return out;
}

/** Everything an attendee can do without an account. */
@Controller('public')
export class PublicController {
  private readonly lastFind = new Map<string, number>();

  constructor(private readonly service: PublicService) {}

  @Get('events/:org/:event')
  event(@Param('org') org: string, @Param('event') event: string) {
    return this.service.getEvent(org, event);
  }

  @Post('events/:org/:event/register')
  register(@Param('org') org: string, @Param('event') event: string, @Body() body: unknown) {
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({ message: 'Check the highlighted fields.', fieldErrors: fieldErrors(parsed.error) });
    }
    return this.service.register(org, event, parsed.data);
  }

  @Post('events/:org/:event/coupon')
  @HttpCode(200)
  coupon(@Param('org') org: string, @Param('event') event: string, @Body() body: unknown) {
    const parsed = couponCheckSchema.safeParse(body);
    if (!parsed.success || !parsed.data.code) throw new BadRequestException({ message: 'Enter a code.', fieldErrors: { coupon: 'Enter a code.' } });
    return this.service.checkCoupon(org, event, parsed.data.code);
  }

  @Get('tickets/:code')
  ticket(@Param('code') code: string) {
    return this.service.getTicket(code);
  }

  @Post('find-ticket')
  @HttpCode(204)
  async find(@Body() body: unknown) {
    const parsed = findTicketSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException({ message: 'Enter the email you registered with.', fieldErrors: fieldErrors(parsed.error) });
    const last = this.lastFind.get(parsed.data.email);
    if (last && Date.now() - last < 60_000) return; // Same quiet answer, no second email within a minute.
    this.lastFind.set(parsed.data.email, Date.now());
    await this.service.findTickets(parsed.data.email, parsed.data.eventId);
  }
}
