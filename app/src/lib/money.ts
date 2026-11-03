import { z } from 'zod';

export const CURRENCY = 'EUR';

/** API amounts are decimal numbers (12.34); storage uses integer cents (1234). */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

function hasAtMostTwoDecimals(value: number): boolean {
  return Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;
}

/** A finite amount with at most two decimal places. Sign and range checks are up to the caller. */
export const amountSchema = z
  .number({ error: 'Amount must be a number' })
  .finite()
  .refine(hasAtMostTwoDecimals, { message: 'Amount must have at most 2 decimal places' });

export const positiveAmountSchema = amountSchema.refine((value) => value > 0, {
  message: 'Amount must be greater than 0',
});
