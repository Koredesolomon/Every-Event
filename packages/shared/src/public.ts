import { z } from 'zod';
import { MAX_GROUP_SIZE, type Branding, type FormQuestion } from './events.js';

const email = z.string().trim().toLowerCase().pipe(z.email('Enter an email, like name@example.com.'));

/** 0803 000 0000 and +234 803 000 0000 both work. Spaces, dashes and brackets are ignored. */
export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s\-()]/g, ''))
  .pipe(z.string().regex(/^(\+?234|0)[789][01]\d{8}$|^\+?\d{8,15}$/, 'Enter a phone number, like 0803 000 0000.'));

export const attendeeSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(120),
  email,
  phone: phoneSchema,
  church: z.string().trim().max(160).default(''),
  /** Set when they picked their church from the organisation's list. The server fills zone and district from it. */
  churchId: z.string().uuid().optional(),
  zone: z.string().trim().max(80).default(''),
  district: z.string().trim().max(80).default(''),
  ticketTypeId: z.string().uuid().optional(),
  answers: z.record(z.string(), z.string().max(500)).default({}),
});

/** A person added to a group. Only a name is needed. */
export const groupMemberSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(120),
  email: email.optional().or(z.literal('').transform(() => undefined)),
  ticketTypeId: z.string().uuid().optional(),
});

export const registerSchema = z.object({
  leader: attendeeSchema,
  members: z.array(groupMemberSchema).max(MAX_GROUP_SIZE - 1).default([]),
  sendTo: z.enum(['me', 'each']).default('me'),
  /** A discount code, for paid events. */
  coupon: z.string().trim().toUpperCase().max(24).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const findTicketSchema = z.object({ email, eventId: z.string().uuid().optional() });

export type RegistrationState = 'open' | 'not-open' | 'closed' | 'paused' | 'full' | 'cancelled' | 'ended';

export type PublicEventDto = {
  id: string;
  orgName: string;
  orgSlug: string;
  slug: string;
  type: 'free' | 'paid';
  title: string;
  category: string;
  description: string;
  hostedBy: string;
  branding: Branding;
  startsAt: string | null;
  endsAt: string | null;
  online: boolean;
  venue: string;
  address: string;
  mapLink: string;
  state: RegistrationState;
  capacity: number | null;
  spacesLeft: number | null;
  groupRegistration: boolean;
  formQuestions: FormQuestion[];
  ticketTypes: { id: string; name: string; priceKobo: number; soldOut: boolean }[];
  /** Set while the early-bird price is running. It applies to the first ticket type. */
  earlyBird: { priceKobo: number; endsAt: string } | null;
  /** Show a discount code field on the form. */
  acceptCoupons: boolean;
  /** False when the organiser has not entered bank details, so a paid event cannot take registrations yet. */
  paymentReady: boolean;
  /** The organisation's churches, when it has set them up. Empty means the form asks for plain text. */
  churches: import('./org.js').PublicChurch[];
};

export type RegisterResult = {
  groupId: string;
  status: 'confirmed' | 'pending_transfer';
  amountKobo: number;
  reference: string | null;
  tickets: { code: string; name: string; type: string }[];
  /** Present for a paid event: where to send the money. */
  bank: { bankName: string; accountName: string; accountNumber: string } | null;
};

export type TicketView = {
  code: string;
  holder: string;
  type: string;
  status: 'valid' | 'used' | 'cancelled' | 'pending';
  checkedInAt: string | null;
  amountKobo: number;
  reference: string | null;
  branding: Branding;
  event: { title: string; startsAt: string | null; endsAt: string | null; online: boolean; venue: string; address: string; hostedBy: string; orgSlug: string; slug: string };
  ticketDesign: { colour: string | null; showChurch: boolean };
  church: string;
};

export const paymentSettingsSchema = z.object({
  bankName: z.string().trim().min(1, 'Enter the bank name.').max(80),
  accountName: z.string().trim().min(1, 'Enter the account name.').max(120),
  accountNumber: z.string().trim().regex(/^\d{10}$/, 'A Nigerian account number has 10 digits.'),
});

export type PaymentSettings = z.infer<typeof paymentSettingsSchema>;
