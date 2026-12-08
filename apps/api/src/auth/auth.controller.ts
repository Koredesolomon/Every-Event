import { BadRequestException, Body, Controller, Get, HttpCode, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  verifyEmailSchema,
} from '@everyevent/shared';
import type { ZodType } from 'zod';
import { AuthService } from './auth.service.js';

export const SESSION_COOKIE = 'ee_session';

export function setSessionCookie(reply: FastifyReply, token: string, expires: Date) {
  reply.setCookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires,
  });
}

function parse<T>(schema: ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (result.success) return result.data;
  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? 'form');
    fieldErrors[key] ??= issue.message;
  }
  throw new BadRequestException({ message: 'Check the highlighted fields.', fieldErrors });
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('sign-up')
  async signUp(@Body() body: unknown, @Res({ passthrough: true }) reply: FastifyReply) {
    const { token, expiresAt, user } = await this.auth.signUp(parse(signUpSchema, body));
    this.setCookie(reply, token, expiresAt);
    return user;
  }

  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body() body: unknown, @Res({ passthrough: true }) reply: FastifyReply) {
    const { token, expiresAt, user } = await this.auth.signIn(parse(signInSchema, body));
    this.setCookie(reply, token, expiresAt);
    return user;
  }

  @Post('sign-out')
  @HttpCode(204)
  async signOut(@Req() req: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    await this.auth.signOut(req.cookies[SESSION_COOKIE]);
    reply.clearCookie(SESSION_COOKIE, { path: '/' });
  }

  @Get('me')
  async me(@Req() req: FastifyRequest) {
    const user = await this.auth.userForToken(req.cookies[SESSION_COOKIE]);
    if (!user) throw new UnauthorizedException({ message: 'Sign in to continue.' });
    return user;
  }

  @Post('verify-email')
  @HttpCode(204)
  async verifyEmail(@Body() body: unknown) {
    await this.auth.verifyEmail(parse(verifyEmailSchema, body).token);
  }

  @Post('resend-verification')
  @HttpCode(204)
  async resendVerification(@Req() req: FastifyRequest) {
    const user = await this.auth.userForToken(req.cookies[SESSION_COOKIE]);
    if (!user) throw new UnauthorizedException({ message: 'Sign in to continue.' });
    await this.auth.sendVerification(user.id);
  }

  @Post('forgot-password')
  @HttpCode(204)
  async forgotPassword(@Body() body: unknown) {
    await this.auth.forgotPassword(parse(forgotPasswordSchema, body).email);
  }

  @Post('reset-password')
  @HttpCode(204)
  async resetPassword(@Body() body: unknown) {
    const { token, password } = parse(resetPasswordSchema, body);
    await this.auth.resetPassword(token, password);
  }

  private setCookie(reply: FastifyReply, token: string, expires: Date) {
    setSessionCookie(reply, token, expires);
  }
}
