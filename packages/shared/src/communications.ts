import { z } from 'zod';

export const AUDIENCES = ['confirmed', 'pending', 'checked-in', 'not-checked-in'] as const;
export type Audience = (typeof AUDIENCES)[number];

export const AUDIENCE_LABELS: Record<Audience, string> = {
  confirmed: 'Everyone confirmed',
  pending: 'Waiting for payment',
  'checked-in': 'People who checked in',
  'not-checked-in': 'Confirmed, not checked in yet',
};

export const messageInputSchema = z.object({
  audience: z.enum(AUDIENCES),
  subject: z.string().trim().min(1, 'Write a subject.').max(150),
  body: z.string().trim().min(1, 'Write your message.').max(5000),
  /** ISO time to send later. Leave out to send now. */
  scheduleAt: z.string().datetime({ offset: true }).nullable().optional(),
});
export type MessageInput = z.infer<typeof messageInputSchema>;

export const remindersPatchSchema = z.object({ dayBefore: z.boolean().optional(), twoHours: z.boolean().optional() });

export type MessageDto = {
  id: string;
  kind: 'manual' | 'reminder' | 'cancelled';
  audience: string;
  subject: string;
  recipientCount: number;
  sentAt: string | null;
  scheduledFor: string | null;
  createdAt: string;
};

export type CommunicationsDto = {
  audiences: Record<Audience, number>;
  messages: MessageDto[];
  reminders: { dayBefore: { on: boolean; sentAt: string | null }; twoHours: { on: boolean; sentAt: string | null } };
};
