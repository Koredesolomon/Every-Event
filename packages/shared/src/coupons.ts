import { z } from 'zod';

export const couponInputSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9-]{3,24}$/, 'Use 3 to 24 letters, numbers or dashes, like YOUTH10.'),
    kind: z.enum(['percent', 'fixed']),
    /** Percent: 1 to 100. Fixed: naira in whole kobo. */
    value: z.number().int().positive('Enter an amount more than zero.'),
    eventIds: z.array(z.string().uuid()).max(200).default([]),
    maxUses: z.number().int().positive('Use 1 or more.').nullable().default(null),
    expiresAt: z.string().datetime().nullable().default(null),
  })
  .refine((c) => c.kind !== 'percent' || c.value <= 100, { path: ['value'], message: 'A percentage can be at most 100.' });
export type CouponInput = z.infer<typeof couponInputSchema>;

export type CouponDto = {
  id: string;
  code: string;
  kind: 'percent' | 'fixed';
  value: number;
  eventIds: string[];
  maxUses: number | null;
  uses: number;
  expiresAt: string | null;
  active: boolean;
  /** Total taken off so far, in kobo. */
  savedKobo: number;
};

/** Spreads a coupon over the ticket prices (kobo). Returns the discount for each ticket; never more than its price. */
export function couponDiscounts(coupon: { kind: 'percent' | 'fixed'; value: number }, prices: number[]): number[] {
  if (coupon.kind === 'percent') return prices.map((p) => Math.floor((p * coupon.value) / 100));
  let left = coupon.value;
  return prices.map((p) => {
    const d = Math.min(p, left);
    left -= d;
    return d;
  });
}

export const couponCheckSchema = z.object({ code: z.string().trim().toUpperCase().max(24) });
export type CouponCheckResult = { code: string; kind: 'percent' | 'fixed'; value: number };
