import { describe, expect, it } from 'vitest';
import { splitPayout, splitStake } from '@/domain/wallet/funds';
import { DomainError, ErrorCode } from '@/lib/errors';

describe('splitStake', () => {
  it('takes the whole stake from real money when it is enough', () => {
    expect(splitStake(500, { real: 1_000, bonus: 2_000 })).toEqual({ fromReal: 500, fromBonus: 0 });
  });

  it('takes real money first and the rest from bonus', () => {
    expect(splitStake(800, { real: 500, bonus: 2_000 })).toEqual({ fromReal: 500, fromBonus: 300 });
  });

  it('takes everything from bonus when there is no real money', () => {
    expect(splitStake(800, { real: 0, bonus: 2_000 })).toEqual({ fromReal: 0, fromBonus: 800 });
  });

  it('accepts a stake of exactly the whole balance', () => {
    expect(splitStake(2_500, { real: 500, bonus: 2_000 })).toEqual({
      fromReal: 500,
      fromBonus: 2_000,
    });
  });

  it('throws INSUFFICIENT_FUNDS one cent over the whole balance', () => {
    const act = (): unknown => splitStake(2_501, { real: 500, bonus: 2_000 });
    expect(act).toThrow(DomainError);
    try {
      act();
    } catch (error) {
      expect(error).toMatchObject({
        code: ErrorCode.InsufficientFunds,
        status: 400,
        details: { required: 25.01, available: 25 },
      });
    }
  });
});

describe('splitPayout', () => {
  it('returns 16.80 proportionally to a 5.00 real + 3.00 bonus stake', () => {
    expect(splitPayout(1_680, { fromReal: 500, fromBonus: 300 })).toEqual({
      toReal: 1_050,
      toBonus: 630,
    });
  });

  it('pays everything to real when the stake had no bonus part', () => {
    expect(splitPayout(1_680, { fromReal: 800, fromBonus: 0 })).toEqual({
      toReal: 1_680,
      toBonus: 0,
    });
  });

  it('pays everything to real for an empty stake', () => {
    expect(splitPayout(100, { fromReal: 0, fromBonus: 0 })).toEqual({ toReal: 100, toBonus: 0 });
  });

  it('rounds the bonus part and gives the remainder to real, losing no cent', () => {
    // 10.01 × 2/3 = 6.6733… → 6.67 bonus, 3.34 real
    expect(splitPayout(1_001, { fromReal: 1, fromBonus: 2 })).toEqual({
      toReal: 334,
      toBonus: 667,
    });
  });

  it('rounds a half cent of the bonus part up', () => {
    expect(splitPayout(5, { fromReal: 1, fromBonus: 1 })).toEqual({ toReal: 2, toBonus: 3 });
  });
});
