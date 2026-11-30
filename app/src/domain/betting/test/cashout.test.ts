import { describe, expect, it } from 'vitest';
import {
  CASHOUT_FACTOR,
  calculateCashout,
  splitCashout,
  type CashoutLeg,
} from '@/domain/betting/cashout';
import { SelectionResult } from '@/domain/events/types';

const leg = (odds: number, currentOdds: number, result: string): CashoutLeg => ({
  odds,
  currentOdds,
  result,
});

describe('calculateCashout', () => {
  it('keeps a 10% margin', () => {
    expect(CASHOUT_FACTOR).toBe(0.9);
  });

  describe('single, stake 10.00 at 2.10', () => {
    it.each([
      ['unchanged at 2.10', 2.1, 900],
      ['shortened to 1.50', 1.5, 1_260],
      ['drifted to 4.20', 4.2, 450],
    ])('offers the right amount when odds %s', (_name, currentOdds, expected) => {
      expect(calculateCashout(1_000, [leg(2.1, currentOdds, SelectionResult.Pending)])).toBe(
        expected,
      );
    });
  });

  describe('multi', () => {
    it('keeps a won leg in the numerator only', () => {
      // 10.00 × (2.00 × 1.50) ÷ 1.20 × 0.9 = 22.50
      const legs = [leg(2, 2, SelectionResult.Won), leg(1.5, 1.2, SelectionResult.Pending)];
      expect(calculateCashout(1_000, legs)).toBe(2_250);
    });

    it('ignores the current odds of a won leg', () => {
      const legs = [leg(2, 7.77, SelectionResult.Won), leg(1.5, 1.2, SelectionResult.Pending)];
      expect(calculateCashout(1_000, legs)).toBe(2_250);
    });

    it('drops a void leg from both products', () => {
      // 10.00 × 2.00 ÷ 2.00 × 0.9 = 9.00, the void leg's 3.00 / 5.00 does not matter
      const legs = [leg(2, 2, SelectionResult.Pending), leg(3, 5, SelectionResult.Void)];
      expect(calculateCashout(1_000, legs)).toBe(900);
    });

    it('uses every pending leg in the denominator', () => {
      // 10.00 × (2.00 × 3.00) ÷ (2.50 × 2.00) × 0.9 = 10.80
      const legs = [leg(2, 2.5, SelectionResult.Pending), leg(3, 2, SelectionResult.Pending)];
      expect(calculateCashout(1_000, legs)).toBe(1_080);
    });
  });

  it('rounds to whole cents', () => {
    // 3.33 × 1.70 ÷ 1.90 × 0.9 = 2.6815… → 2.68
    expect(calculateCashout(333, [leg(1.7, 1.9, SelectionResult.Pending)])).toBe(268);
  });
});

describe('splitCashout', () => {
  it('returns 7.20 proportionally to a 5.00 real + 3.00 bonus stake', () => {
    expect(splitCashout(720, { fromReal: 500, fromBonus: 300 })).toEqual({
      toReal: 450,
      toBonus: 270,
    });
  });

  it('credits everything to real when the stake was real money only', () => {
    expect(splitCashout(720, { fromReal: 800, fromBonus: 0 })).toEqual({
      toReal: 720,
      toBonus: 0,
    });
  });

  it('credits everything to bonus when the stake was bonus money only', () => {
    expect(splitCashout(720, { fromReal: 0, fromBonus: 800 })).toEqual({
      toReal: 0,
      toBonus: 720,
    });
  });
});
