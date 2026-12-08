import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import type { SessionUser } from '@everyevent/shared';
import { SESSION_COOKIE } from './auth.controller.js';
import { AuthService } from './auth.service.js';

export type AuthedRequest = FastifyRequest & { user: SessionUser };

/** Lets a request through only with a valid session cookie, and attaches the person to `req.user`. */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const user = await this.auth.userForToken(req.cookies?.[SESSION_COOKIE]);
    if (!user) throw new UnauthorizedException({ message: 'Sign in to continue.' });
    req.user = user;
    return true;
  }
}
