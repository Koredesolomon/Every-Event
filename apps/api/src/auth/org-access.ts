import { ForbiddenException } from '@nestjs/common';
import { can, type Permission } from '@everyevent/shared';
import type { AuthedRequest } from './session.guard.js';

/** The caller's organisation id, or a clear refusal when their role does not allow `permission`. */
export function requireOrg(req: AuthedRequest, permission: Permission): string {
  const org = req.user.organisation;
  if (!org) throw new ForbiddenException({ message: 'Create an organisation first.' });
  if (!can(org.role, permission)) {
    throw new ForbiddenException({ message: 'Your role does not allow that. Ask an owner if you need it.' });
  }
  return org.id;
}

/** The caller's organisation id, for things every role may look at. */
export function memberOrg(req: AuthedRequest): string {
  const org = req.user.organisation;
  if (!org) throw new ForbiddenException({ message: 'Create an organisation first.' });
  return org.id;
}
