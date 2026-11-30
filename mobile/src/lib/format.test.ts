import { describe, expect, it } from 'vitest';
import { formatMoney, formatStatus, parseAmount } from './format';

describe('formatMoney', () => {
  it('shows euros with two decimals', () => {
    expect(formatMoney(5)).toBe('€5.00');
    expect(formatMoney(12.3)).toBe('€12.30');
  });
});

describe('formatStatus', () => {
  it('replaces the underscore like the website', () => {
    expect(formatStatus('CASHED_OUT')).toBe('CASHED OUT');
  });
});

describe('parseAmount', () => {
  it('accepts a decimal point or a decimal comma', () => {
    expect(parseAmount('12.5')).toBe(12.5);
    expect(parseAmount(' 12,50 ')).toBe(12.5);
  });

  it('gives NaN for an empty or non-numeric field', () => {
    expect(parseAmount('')).toBeNaN();
    expect(parseAmount('abc')).toBeNaN();
  });
});
