import { background } from '../mail/background.js';
import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, inArray, invites, isNull, memberships, organisations, users, events, type Db } from '@everyevent/db';
import { ROLE_SUMMARY, ROLE_LABELS, normaliseRole, type InviteInfo, type InviteInput, type TeamMember } from '@everyevent/shared';
import { DB } from '../db/db.module.js';
import { AuthService } from '../auth/auth.service.js';
import { hashPassword } from '../auth/password.js';
import { MailService } from '../mail/mail.service.js';

const INVITE_DAYS = 7;
const hash = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class TeamService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly mail: MailService,
    private readonly auth: AuthService,
  ) {}

  async list(orgId: string, meId: string): Promise<TeamMember[]> {
    const members = await this.db
      .select({ userId: users.id, name: users.name, email: users.email, role: memberships.role })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(eq(memberships.organisationId, orgId))
      .orderBy(memberships.createdAt);
    const pending = await this.db
      .select()
      .from(invites)
      .where(and(eq(invites.organisationId, orgId), isNull(invites.acceptedAt), gt(invites.expiresAt, new Date())))
      .orderBy(invites.createdAt);
    return [
      ...members.map((m) => ({ userId: m.userId, name: m.name, email: m.email, role: normaliseRole(m.role), status: 'accepted' as const, isYou: m.userId === meId })),
      ...pending.map((i) => ({ userId: i.id, inviteId: i.id, name: i.email, email: i.email, role: normaliseRole(i.role), status: 'invited' as const, isYou: false })),
    ];
  }

  async invite(orgId: string, inviter: { id: string; name: string }, input: InviteInput) {
    const [existing] = await this.db
      .select({ id: users.id })
      .from(users)
      .innerJoin(memberships, eq(memberships.userId, users.id))
      .where(and(eq(users.email, input.email), eq(memberships.organisationId, orgId)))
      .limit(1);
    if (existing) throw new ConflictException({ message: 'That person is already on your team.' });

    if (input.eventIds.length) {
      const found = await this.db.select({ id: events.id }).from(events).where(and(eq(events.organisationId, orgId), inArray(events.id, input.eventIds)));
      if (found.length !== input.eventIds.length) throw new BadRequestException({ message: 'One of those events is not yours.' });
    }
    const token = randomBytes(32).toString('base64url');
    // A second invite to the same address replaces the first, so only the newest link works.
    await this.db.delete(invites).where(and(eq(invites.organisationId, orgId), eq(invites.email, input.email), isNull(invites.acceptedAt)));
    await this.db.insert(invites).values({
      organisationId: orgId,
      email: input.email,
      role: input.role,
      eventIds: input.role === 'checkin' ? input.eventIds : [],
      tokenHash: hash(token),
      invitedBy: inviter.id,
      expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
    });
    const [org] = await this.db.select({ name: organisations.name }).from(organisations).where(eq(organisations.id, orgId)).limit(1);
    const eventNames =
      input.role === 'checkin' && input.eventIds.length
        ? (await this.db.select({ title: events.title }).from(events).where(inArray(events.id, input.eventIds))).map((e) => e.title).join(', ')
        : '';
    background(this.mail.sendInvite(input.email, {
      inviter: inviter.name,
      organisation: org?.name ?? 'an organisation',
      role: ROLE_LABELS[input.role],
      summary: ROLE_SUMMARY[input.role],
      events: eventNames,
      token,
    }));
  }

  async revoke(orgId: string, inviteId: string) {
    const gone = await this.db.delete(invites).where(and(eq(invites.id, inviteId), eq(invites.organisationId, orgId))).returning({ id: invites.id });
    if (!gone.length) throw new NotFoundException({ message: 'We could not find that invite.' });
  }

  async changeRole(orgId: string, userId: string, meId: string, role: InviteInput['role'] | 'owner') {
    if (userId === meId) throw new ConflictException({ message: 'You cannot change your own role.' });
    const done = await this.db
      .update(memberships)
      .set({ role })
      .where(and(eq(memberships.organisationId, orgId), eq(memberships.userId, userId)))
      .returning({ userId: memberships.userId });
    if (!done.length) throw new NotFoundException({ message: 'We could not find that person.' });
  }

  async remove(orgId: string, userId: string, meId: string) {
    if (userId === meId) throw new ConflictException({ message: 'You cannot remove yourself.' });
    const done = await this.db
      .delete(memberships)
      .where(and(eq(memberships.organisationId, orgId), eq(memberships.userId, userId)))
      .returning({ userId: memberships.userId });
    if (!done.length) throw new NotFoundException({ message: 'We could not find that person.' });
  }

  private async openInvite(token: string) {
    const [row] = await this.db
      .select({ i: invites, org: organisations.name, inviter: users.name })
      .from(invites)
      .innerJoin(organisations, eq(organisations.id, invites.organisationId))
      .leftJoin(users, eq(users.id, invites.invitedBy))
      .where(and(eq(invites.tokenHash, hash(token)), isNull(invites.acceptedAt), gt(invites.expiresAt, new Date())))
      .limit(1);
    if (!row) throw new BadRequestException({ message: 'This invite has expired or was already used. Ask for a new one.' });
    return row;
  }

  async preview(token: string): Promise<InviteInfo> {
    const { i, org, inviter } = await this.openInvite(token);
    const [account] = await this.db.select({ id: users.id }).from(users).where(eq(users.email, i.email)).limit(1);
    return { organisation: org, role: normaliseRole(i.role), email: i.email, invitedBy: inviter ?? 'Someone', hasAccount: Boolean(account) };
  }

  /** Joins the team. A new person sets a name and password here. Someone with an account must already be signed in as that address. */
  async accept(token: string, signedIn: { id: string; email: string } | null, creds: { name?: string; password?: string }) {
    const { i } = await this.openInvite(token);
    const [account] = await this.db.select().from(users).where(eq(users.email, i.email)).limit(1);
    let userId: string;
    if (account) {
      if (!signedIn || signedIn.email !== i.email) {
        throw new UnauthorizedException({ message: `Sign in as ${i.email} to accept this invite.`, code: 'sign-in-required' });
      }
      userId = account.id;
    } else {
      if (!creds.name?.trim()) throw new BadRequestException({ message: 'Enter your name.', fieldErrors: { name: 'Enter your name.' } });
      if (!creds.password || creds.password.length < 8) {
        throw new BadRequestException({ message: 'Use at least 8 characters.', fieldErrors: { password: 'Use at least 8 characters.' } });
      }
      // Having the emailed link proves the address, so it counts as confirmed.
      const [created] = await this.db
        .insert(users)
        .values({ email: i.email, name: creds.name.trim(), passwordHash: await hashPassword(creds.password), emailVerifiedAt: new Date() })
        .returning({ id: users.id });
      userId = created!.id;
    }
    await this.db.transaction(async (tx) => {
      await tx
        .insert(memberships)
        .values({ userId, organisationId: i.organisationId, role: i.role, eventIds: i.eventIds })
        .onConflictDoUpdate({ target: [memberships.userId, memberships.organisationId], set: { role: i.role, eventIds: i.eventIds } });
      await tx.update(users).set({ activeOrganisationId: i.organisationId }).where(eq(users.id, userId));
      await tx.update(invites).set({ acceptedAt: new Date() }).where(eq(invites.id, i.id));
    });
    return this.auth.startSession(userId);
  }
}
