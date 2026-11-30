import { describe, expect, it } from 'vitest';
import { amountSchema, fromCents, positiveAmountSchema, toCents } from '@/lib/money';

describe('toCents', () => {
  it.each([
    [19.99, 1999],
    [0.1 + 0.2, 30],
    [0, 0],
    [0.01, 1],
    [10, 1000],
    [-5.25, -525],
  ])('converts %d to %d cents', (amount, cents) => {
    expect(toCents(amount)).toBe(cents);
  });
});

describe('fromCents', () => {
  it.each([
    [1999, 19.99],
    [30, 0.3],
    [1, 0.01],
    [0, 0],
    [100_000, 1000],
  ])('converts %d cents to %d', (cents, amount) => {
    expect(fromCents(cents)).toBe(amount);
  });

  it('round-trips through toCents', () => {
    expect(toCents(fromCents(1999))).toBe(1999);
  });
});

describe('amountSchema', () => {
  it.each([0, 10, 10.5, 10.55, 0.01, -3.25, 0.1 + 0.2])('accepts %d', (value) => {
    expect(amountSchema.safeParse(value).success).toBe(true);
  });

  it.each([10.555, 0.001, Number.POSITIVE_INFINITY, Number.NaN])('rejects %d', (value) => {
    expect(amountSchema.safeParse(value).success).toBe(false);
  });

  it('rejects a non-number', () => {
    expect(amountSchema.safeParse('10').success).toBe(false);
  });

  it('explains a third decimal place', () => {
    const result = amountSchema.safeParse(1.234);
    expect(result.error?.issues[0]?.message).toBe('Amount must have at most 2 decimal places');
  });
});

describe('positiveAmountSchema', () => {
  it.each([0.01, 1, 99.99])('accepts %d', (value) => {
    expect(positiveAmountSchema.safeParse(value).success).toBe(true);
  });

  it.each([0, -0.01, -10])('rejects %d as not greater than zero', (value) => {
    const result = positiveAmountSchema.safeParse(value);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Amount must be greater than 0');
  });

  it('rejects more than two decimal places', () => {
    expect(positiveAmountSchema.safeParse(0.005).success).toBe(false);
  });
});
