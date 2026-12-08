import { background } from '../mail/background.js';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import {
  and,
  authTokens,
  desc,
  eq,
  gt,
  isNull,
  memberships,
  organisations,
  sessions,
  users,
  type Db,
} from '@everyevent/db';
import { slugify, type SessionUser, type SignInInput, type SignUpInput } from '@everyevent/shared';
import { DB } from '../db/db.module.js';
import { MailService } from '../mail/mail.service.js';
import { hashPassword, verifyPassword } from './password.js';

export const SESSION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const VERIFY_HOURS = 24;
const RESET_HOURS = 1;
const HOUR_MS = 60 * 60 * 1000;
/** One email per address and purpose a minute, so the form cannot be used to flood an inbox. */
const RESEND_GAP_MS = 60 * 1000;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

/** Drizzle wraps the driver error, so the Postgres code can sit on `cause`. */
function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } };
  return e.code === '23505' || e.cause?.code === '23505';
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** Checked when the email is unknown, so a miss takes as long as a wrong password. */
const dummyHash = hashPassword('not-a-real-password');

@Injectable()
export class AuthService {
  /** Failed sign-ins per email. In memory: fine for one server, move to Redis when there are several. */
  private readonly failures = new Map<string, { count: number; since: number }>();

  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly mail: MailService,
  ) {}

  async signUp(input: SignUpInput) {
    const passwordHash = await hashPassword(input.password);
    try {
      const userId = await this.db.transaction(async (tx) => {
        const [user] = await tx
          .insert(users)
          .values({ email: input.email, name: input.name, passwordHash })
          .returning({ id: users.id });
        const slug = await this.freeOrgSlug(tx, input.organisation);
        const [org] = await tx
          .insert(organisations)
          .values({ name: input.organisation, slug })
          .returning({ id: organisations.id });
        await tx.insert(memberships).values({ userId: user.id, organisationId: org.id, role: 'owner' });
        return user.id;
      });
      background(this.sendVerification(userId));
      background(this.mail.sendWelcome(input.email, { name: input.name, organisation: input.organisation }));
      return this.startSession(userId);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException({
          message: 'An account with this email already exists. Sign in instead.',
          fieldErrors: { email: 'An account with this email already exists.' },
        });
      }
      throw error;
    }
  }

  async signIn(input: SignInInput) {
    this.assertNotLockedOut(input.email);
    const [user] = await this.db.select().from(users).where(eq(users.email, input.email)).limit(1);
    const ok = await verifyPassword(input.password, user?.passwordHash ?? (await dummyHash));
    if (!user || !ok) {
      this.recordFailure(input.email);
      throw new UnauthorizedException({ message: 'The email or password is not right. Check them and try again.' });
    }
    this.failures.delete(input.email);
    return this.startSession(user.id);
  }

  async signOut(token: string | undefined) {
    if (token) await this.db.delete(sessions).where(eq(sessions.id, hashToken(token)));
  }

  /** The person behind a cookie token, or null when it is missing, unknown or expired. */
  async userForToken(token: string | undefined): Promise<SessionUser | null> {
    if (!token) return null;
    const [row] = await this.db
      .select({ id: users.id, name: users.name, email: users.email, verifiedAt: users.emailVerifiedAt, activeOrganisationId: users.activeOrganisationId })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date())))
      .limit(1);
    if (!row) return null;
    const mine = await this.db
      .select({ id: organisations.id, name: organisations.name, role: memberships.role, eventIds: memberships.eventIds })
      .from(memberships)
      .innerJoin(organisations, eq(organisations.id, memberships.organisationId))
      .where(eq(memberships.userId, row.id))
      .orderBy(memberships.createdAt);
    // Someone who belongs to several organisations works in the one they last joined or chose.
    const org = mine.find((m) => m.id === row.activeOrganisationId) ?? mine[0];
    const { verifiedAt, activeOrganisationId: _active, ...person } = row;
    return {
      ...person,
      emailVerified: verifiedAt !== null,
      organisation: org ? { id: org.id, name: org.name, role: org.role, eventIds: z.array(z.string()).catch([]).parse(org.eventIds) } : null,
    };
  }

  /** A public-link name for the organisation: its own name, with a short suffix when that is taken. */
  private async freeOrgSlug(tx: Pick<Db, 'select'>, name: string) {
    const base = slugify(name, 'church');
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = attempt === 0 ? base : `${base}-${randomBytes(2).toString('hex')}`;
      const [taken] = await tx.select({ id: organisations.id }).from(organisations).where(eq(organisations.slug, candidate)).limit(1);
      if (!taken) return candidate;
    }
    return `${base}-${randomBytes(4).toString('hex')}`;
  }

  /** Emails a confirm link. Silent when the person is already verified or one went out a moment ago. */
  async sendVerification(userId: string) {
    const [user] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user || user.emailVerifiedAt) return;
    const token = await this.issueToken(userId, 'verify_email', VERIFY_HOURS);
    if (token) background(this.mail.sendVerification(user.email, user.name, token));
  }

  async verifyEmail(token: string) {
    const userId = await this.consumeToken(token, 'verify_email');
    await this.db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, userId));
  }

  /** Always succeeds from the caller's side, and sends in the background, so timing does not reveal which emails have accounts. */
  async forgotPassword(email: string) {
    const [user] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) return;
    const token = await this.issueToken(user.id, 'reset_password', RESET_HOURS);
    if (token) background(this.mail.sendPasswordReset(user.email, user.name, token));
  }

  /** Sets the new password and signs the account out everywhere, in case someone else had it. */
  async resetPassword(token: string, password: string) {
    const userId = await this.consumeToken(token, 'reset_password');
    const passwordHash = await hashPassword(password);
    await this.db.transaction(async (tx) => {
      await tx.update(users).set({ passwordHash }).where(eq(users.id, userId));
      await tx.delete(sessions).where(eq(sessions.userId, userId));
    });
  }

  /** Creates a one-time token, or returns null if one was issued less than a minute ago. */
  private async issueToken(userId: string, purpose: 'verify_email' | 'reset_password', hours: number) {
    const [latest] = await this.db
      .select({ createdAt: authTokens.createdAt })
      .from(authTokens)
      .where(and(eq(authTokens.userId, userId), eq(authTokens.purpose, purpose)))
      .orderBy(desc(authTokens.createdAt))
      .limit(1);
    if (latest && Date.now() - latest.createdAt.getTime() < RESEND_GAP_MS) return null;
    await this.db.delete(authTokens).where(and(eq(authTokens.userId, userId), eq(authTokens.purpose, purpose)));
    const token = randomBytes(32).toString('base64url');
    await this.db.insert(authTokens).values({
      id: hashToken(token),
      userId,
      purpose,
      expiresAt: new Date(Date.now() + hours * HOUR_MS),
    });
    return token;
  }

  /** Marks a token used and returns its owner. The update only matches an unused, unexpired token, so it works once. */
  private async consumeToken(token: string, purpose: 'verify_email' | 'reset_password') {
    const [row] = await this.db
      .update(authTokens)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(authTokens.id, hashToken(token)),
          eq(authTokens.purpose, purpose),
          isNull(authTokens.usedAt),
          gt(authTokens.expiresAt, new Date()),
        ),
      )
      .returning({ userId: authTokens.userId });
    if (!row) {
      throw new BadRequestException({
        message: 'This link has expired or was already used. Ask for a new one.',
      });
    }
    return row.userId;
  }

  /** Signs a person in without a password, for flows that have already proven who they are (an invite link). */
  async startSession(userId: string) {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY_MS);
    await this.db.insert(sessions).values({ id: hashToken(token), userId, expiresAt });
    const user = await this.userForToken(token);
    return { token, expiresAt, user: user! };
  }

  private assertNotLockedOut(email: string) {
    const entry = this.failures.get(email);
    if (!entry) return;
    if (Date.now() - entry.since > ATTEMPT_WINDOW_MS) {
      this.failures.delete(email);
      return;
    }
    if (entry.count >= MAX_ATTEMPTS) {
      throw new HttpException(
        { message: 'Too many tries. Wait a few minutes, then try again.' },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private recordFailure(email: string) {
    const entry = this.failures.get(email);
    if (!entry || Date.now() - entry.since > ATTEMPT_WINDOW_MS) {
      this.failures.set(email, { count: 1, since: Date.now() });
    } else {
      entry.count += 1;
    }
  }
}
