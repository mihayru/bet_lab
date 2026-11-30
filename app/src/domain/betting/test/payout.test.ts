import { describe, expect, it } from 'vitest';
import {
  calculatePotentialPayout,
  calculateTotalOdds,
  roundOdds,
  settleLegs,
  type LegOutcome,
} from '@/domain/betting/payout';
import { BetStatus } from '@/domain/betting/types';
import { SelectionResult } from '@/domain/events/types';

const won = (odds: number): LegOutcome => ({ odds, result: SelectionResult.Won });
const lost = (odds: number): LegOutcome => ({ odds, result: SelectionResult.Lost });
const voided = (odds: number): LegOutcome => ({ odds, result: SelectionResult.Void });
const pending = (odds: number): LegOutcome => ({ odds, result: SelectionResult.Pending });

describe('roundOdds', () => {
  it.each([
    [7.14, 7.14],
    [2.8275, 2.83],
    [2.824, 2.82],
    [1, 1],
  ])('rounds %d to %d', (odds, rounded) => {
    expect(roundOdds(odds)).toBe(rounded);
  });
});

describe('calculateTotalOdds', () => {
  it('multiplies 2.10 × 3.40 into 7.14', () => {
    expect(calculateTotalOdds([2.1, 3.4])).toBe(7.14);
  });

  it('rounds 1.95 × 1.45 = 2.8275 up to 2.83', () => {
    expect(calculateTotalOdds([1.95, 1.45])).toBe(2.83);
  });

  it('returns the odds of a single leg unchanged', () => {
    expect(calculateTotalOdds([2.5])).toBe(2.5);
  });

  it('multiplies three legs', () => {
    // 1.50 × 1.50 × 1.50 = 3.375 → 3.38
    expect(calculateTotalOdds([1.5, 1.5, 1.5])).toBe(3.38);
  });

  it('returns 1 for no legs', () => {
    expect(calculateTotalOdds([])).toBe(1);
  });
});

describe('calculatePotentialPayout', () => {
  it('multiplies the stake by the total odds', () => {
    expect(calculatePotentialPayout(1_000, 7.14)).toBe(7_140);
  });

  it('rounds to whole cents', () => {
    // 333 × 1.55 = 516.15 → 516; 335 × 1.55 = 519.25 → 519; 1 × 2.5 = 2.5 → 3
    expect(calculatePotentialPayout(333, 1.55)).toBe(516);
    expect(calculatePotentialPayout(335, 1.55)).toBe(519);
    expect(calculatePotentialPayout(1, 2.5)).toBe(3);
  });

  it('pays the stake back at odds 1.0', () => {
    expect(calculatePotentialPayout(1_234, 1)).toBe(1_234);
  });
});

describe('settleLegs', () => {
  describe('single', () => {
    it('pays stake × odds when the leg won', () => {
      expect(settleLegs([won(2.1)], 1_000)).toEqual({ status: BetStatus.Won, payoutCents: 2_100 });
    });

    it('pays nothing when the leg lost', () => {
      expect(settleLegs([lost(2.1)], 1_000)).toEqual({ status: BetStatus.Lost, payoutCents: 0 });
    });

    it('refunds the stake when the leg is void', () => {
      expect(settleLegs([voided(2.1)], 1_000)).toEqual({
        status: BetStatus.Void,
        payoutCents: 1_000,
      });
    });

    it('stays open while the leg is pending', () => {
      expect(settleLegs([pending(2.1)], 1_000)).toBeNull();
    });
  });

  describe('multi', () => {
    it('is LOST as soon as one leg lost, even with legs still pending', () => {
      expect(settleLegs([lost(2.1), pending(3.4), pending(1.5)], 1_000)).toEqual({
        status: BetStatus.Lost,
        payoutCents: 0,
      });
    });

    it('is LOST when one leg lost and the others won', () => {
      expect(settleLegs([won(2.1), lost(3.4)], 1_000)).toEqual({
        status: BetStatus.Lost,
        payoutCents: 0,
      });
    });

    it('stays open when a won leg is waiting for a pending one', () => {
      expect(settleLegs([won(2.1), pending(3.4)], 1_000)).toBeNull();
    });

    it('pays stake × product of odds when every leg won', () => {
      expect(settleLegs([won(2.1), won(3.4)], 1_000)).toEqual({
        status: BetStatus.Won,
        payoutCents: 7_140,
      });
    });

    it('pays only the won leg odds when the other leg is void', () => {
      expect(settleLegs([won(2.1), voided(3.4)], 1_000)).toEqual({
        status: BetStatus.Won,
        payoutCents: 2_100,
      });
    });

    it('refunds the stake when every leg is void', () => {
      expect(settleLegs([voided(2.1), voided(3.4)], 1_000)).toEqual({
        status: BetStatus.Void,
        payoutCents: 1_000,
      });
    });
  });
});
