import { z } from 'zod';
import type { Role } from './permissions.js';

export const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter your email, like name@church.org.'));

export const signUpSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(120),
  organisation: z
    .string()
    .trim()
    .min(1, 'Enter the name of your church, district or denomination.')
    .max(160),
  email,
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
    .max(MAX_PASSWORD_LENGTH, `Use at most ${MAX_PASSWORD_LENGTH} characters.`),
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.').max(MAX_PASSWORD_LENGTH),
});

const password = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
  .max(MAX_PASSWORD_LENGTH, `Use at most ${MAX_PASSWORD_LENGTH} characters.`);

export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({ token: z.string().min(1, 'This link is not complete.'), password });
export const verifyEmailSchema = z.object({ token: z.string().min(1, 'This link is not complete.') });

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;

/** What the API returns for the signed-in person. */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  organisation: { id: string; name: string; role: Role; eventIds: string[] } | null;
};

/** Error body for a failed request: a message, plus per-field messages when the input was wrong. */
export type ApiError = { message: string; fieldErrors?: Record<string, string> };

export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(120),
  email,
  message: z.string().trim().min(10, 'Tell us a little more, at least 10 characters.').max(4000, 'Keep it under 4,000 characters.'),
});

export type ContactInput = z.infer<typeof contactSchema>;
