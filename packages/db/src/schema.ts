import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

export const tokenPurpose = pgEnum('token_purpose', ['verify_email', 'reset_password']);

export const memberRole = pgEnum('member_role', ['owner', 'admin', 'staff', 'finance', 'checkin', 'viewer']);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  /** Always stored lower case. */
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  /** Which organisation they are working in, for people who belong to more than one. */
  activeOrganisationId: uuid('active_organisation_id'),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/** A church, zone, district or denomination. Hierarchy comes later. */
export const organisations = pgTable('organisations', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  /** Used in public links: /e/<slug>/<event-slug>. */
  slug: text('slug').notNull().unique(),
  /** Where bank transfers go: { bankName, accountName, accountNumber }. Empty until the organiser sets it. */
  payment: jsonb('payment').notNull().default({}),
  /** { contactEmail, phone, address } */
  profile: jsonb('profile').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const memberships = pgTable(
  'memberships',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    role: memberRole('role').notNull(),
    /** Check-in staff only: the events they can scan at. Empty means all of them. */
    eventIds: jsonb('event_ids').notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.organisationId] })],
);

/** `id` is the SHA-256 of the cookie token, so a leaked table cannot be replayed. */
export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

/** One-time links sent by email. `id` is the SHA-256 of the token in the link. */
export const authTokens = pgTable(
  'auth_tokens',
  {
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    purpose: tokenPurpose('purpose').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('auth_tokens_user_idx').on(t.userId, t.purpose)],
);

export const eventType = pgEnum('event_type', ['free', 'paid']);
export const eventStatus = pgEnum('event_status', ['draft', 'published', 'paused', 'ended', 'cancelled']);
export const eventVisibility = pgEnum('event_visibility', ['public', 'link']);

/** Questions, branding and ticket-design settings live in JSON: they are read and written whole, never queried. */
export const events = pgTable(
  'events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    type: eventType('type').notNull(),
    status: eventStatus('status').notNull().default('draft'),
    title: text('title').notNull().default(''),
    category: text('category').notNull().default(''),
    description: text('description').notNull().default(''),
    hostedBy: text('hosted_by').notNull().default(''),
    branding: jsonb('branding').notNull().default({}),
    startsAt: timestamp('starts_at', { withTimezone: true }),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    online: boolean('online').notNull().default(false),
    venue: text('venue').notNull().default(''),
    address: text('address').notNull().default(''),
    mapLink: text('map_link').notNull().default(''),
    onlineLink: text('online_link').notNull().default(''),
    registrationOpensAt: timestamp('registration_opens_at', { withTimezone: true }),
    registrationClosesAt: timestamp('registration_closes_at', { withTimezone: true }),
    capacity: integer('capacity'),
    groupRegistration: boolean('group_registration').notNull().default(true),
    requireLogin: boolean('require_login').notNull().default(false),
    acceptCoupons: boolean('accept_coupons').notNull().default(true),
    earlyBird: jsonb('early_bird').notNull().default({}),
    formQuestions: jsonb('form_questions').notNull().default([]),
    ticketDesign: jsonb('ticket_design').notNull().default({}),
    scanDetails: jsonb('scan_details').notNull().default({}),
    visibility: eventVisibility('visibility').notNull().default('public'),
    /** Automatic reminders: { dayBefore, twoHours } switches, and when each was last sent. */
    reminders: jsonb('reminders').notNull().default({}),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('events_org_slug').on(t.organisationId, t.slug), index('events_org_idx').on(t.organisationId)],
);

/** Prices are whole kobo (₦1 = 100 kobo), so money is never a decimal. */
export const ticketTypes = pgTable(
  'ticket_types',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    priceKobo: integer('price_kobo').notNull().default(0),
    /** Null means no limit beyond the event's own spaces. */
    limit: integer('limit'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [index('ticket_types_event_idx').on(t.eventId)],
);

export const registrationStatus = pgEnum('registration_status', [
  'confirmed',
  'pending_transfer',
  'payment_failed',
  'cancelled',
]);

/** One row per person with a ticket. A group registration is several rows sharing `groupId`. */
export const registrations = pgTable(
  'registrations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    ticketTypeId: uuid('ticket_type_id').references(() => ticketTypes.id, { onDelete: 'set null' }),
    groupId: uuid('group_id'),
    /** The church they picked from the organisation's list. Null when they typed their own. */
    churchId: uuid('church_id'),
    /** The person who registered the group (or the only person). */
    isLeader: boolean('is_leader').notNull().default(true),
    /** The code on the ticket QR, like EE-TKT-7K3M9Q. */
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull().default(''),
    church: text('church').notNull().default(''),
    zone: text('zone').notNull().default(''),
    district: text('district').notNull().default(''),
    answers: jsonb('answers').notNull().default({}),
    status: registrationStatus('status').notNull(),
    amountKobo: integer('amount_kobo').notNull().default(0),
    /** What the attendee writes in the transfer note, like EE-5K2R9. Shared by a whole group. */
    reference: text('reference'),
    /** The coupon used, and how much it took off this ticket. */
    couponId: uuid('coupon_id'),
    discountKobo: integer('discount_kobo').notNull().default(0),
    checkedInAt: timestamp('checked_in_at', { withTimezone: true }),
    /** Who scanned them in, for "Already checked in by Kemi". */
    checkedInBy: text('checked_in_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('registrations_event_idx').on(t.eventId), index('registrations_email_idx').on(t.email)],
);

export const orgUnitKind = pgEnum('org_unit_kind', ['district', 'zone', 'church']);

/** The district > zone > church tree people pick from. Renaming is safe: registrations keep the names they were made with. */
export const orgUnits = pgTable(
  'org_units',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id'),
    kind: orgUnitKind('kind').notNull(),
    name: text('name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('org_units_org_idx').on(t.organisationId, t.parentId)],
);

export const invites = pgTable(
  'invites',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    role: memberRole('role').notNull(),
    eventIds: jsonb('event_ids').notNull().default([]),
    /** SHA-256 of the token in the email link. */
    tokenHash: text('token_hash').notNull().unique(),
    invitedBy: uuid('invited_by').references(() => users.id, { onDelete: 'set null' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('invites_org_idx').on(t.organisationId)],
);

export const messageKind = pgEnum('message_kind', ['manual', 'reminder', 'cancelled']);

/** An email to an event's attendees: written by the organiser, or sent for them (reminders, cancellation). */
export const messages = pgTable(
  'messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    kind: messageKind('kind').notNull().default('manual'),
    /** Who it goes to: 'confirmed', 'pending', 'checked-in', 'not-checked-in' or 'everyone'. */
    audience: text('audience').notNull(),
    subject: text('subject').notNull(),
    body: text('body').notNull(),
    scheduledFor: timestamp('scheduled_for', { withTimezone: true }),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    recipientCount: integer('recipient_count').notNull().default(0),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('messages_event_idx').on(t.eventId)],
);

export const couponKind = pgEnum('coupon_kind', ['percent', 'fixed']);

/** A discount code for paid events. "percent" is 1-100; "fixed" is whole kobo taken off the total. */
export const coupons = pgTable(
  'coupons',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organisationId: uuid('organisation_id')
      .notNull()
      .references(() => organisations.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    kind: couponKind('kind').notNull(),
    value: integer('value').notNull(),
    /** Events it works on. Empty means every paid event. */
    eventIds: jsonb('event_ids').notNull().default([]),
    maxUses: integer('max_uses'),
    uses: integer('uses').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('coupons_org_code').on(t.organisationId, t.code)],
);
