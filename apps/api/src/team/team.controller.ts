import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { inviteSchema, roleSchema } from '@everyevent/shared';
import { z } from 'zod';
import { requireOrg } from '../auth/org-access.js';
import { SESSION_COOKIE, setSessionCookie } from '../auth/auth.controller.js';
import { AuthService } from '../auth/auth.service.js';
import { SessionGuard, type AuthedRequest } from '../auth/session.guard.js';
import { TeamService } from './team.service.js';

@Controller()
export class TeamController {
  constructor(
    private readonly team: TeamService,
    private readonly auth: AuthService,
  ) {}

  @Get('team')
  @UseGuards(SessionGuard)
  list(@Req() req: AuthedRequest) {
    return this.team.list(requireOrg(req, 'team.read'), req.user.id);
  }

  @Post('team/invites')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  async invite(@Req() req: AuthedRequest, @Body() body: unknown) {
    const orgId = requireOrg(req, 'team.manage');
    const parsed = inviteSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({ message: parsed.error.issues[0]?.message ?? 'Check the invite.', fieldErrors: { [String(parsed.error.issues[0]?.path[0] ?? 'form')]: parsed.error.issues[0]?.message ?? '' } });
    }
    await this.team.invite(orgId, { id: req.user.id, name: req.user.name }, parsed.data);
  }

  @Delete('team/invites/:id')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  async revoke(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    await this.team.revoke(requireOrg(req, 'team.manage'), id);
  }

  @Patch('team/members/:userId')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  async role(@Req() req: AuthedRequest, @Param('userId', ParseUUIDPipe) userId: string, @Body() body: unknown) {
    const parsed = z.object({ role: roleSchema }).safeParse(body);
    if (!parsed.success) throw new BadRequestException({ message: 'Choose a role.' });
    await this.team.changeRole(requireOrg(req, 'team.manage'), userId, req.user.id, parsed.data.role);
  }

  @Delete('team/members/:userId')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  async remove(@Req() req: AuthedRequest, @Param('userId', ParseUUIDPipe) userId: string) {
    await this.team.remove(requireOrg(req, 'team.manage'), userId, req.user.id);
  }

  /** The invite page asks who invited you and to what, before showing the form. No sign-in needed. */
  @Get('invites/:token')
  preview(@Param('token') token: string) {
    return this.team.preview(token);
  }

  @Post('invites/:token/accept')
  async accept(@Param('token') token: string, @Body() body: unknown, @Req() req: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    const parsed = z.object({ name: z.string().max(120).optional(), password: z.string().max(128).optional() }).safeParse(body ?? {});
    const signedIn = await this.auth.userForToken(req.cookies?.[SESSION_COOKIE]);
    const { token: session, expiresAt, user } = await this.team.accept(token, signedIn ? { id: signedIn.id, email: signedIn.email } : null, parsed.success ? parsed.data : {});
    setSessionCookie(reply, session, expiresAt);
    return user;
  }
}
