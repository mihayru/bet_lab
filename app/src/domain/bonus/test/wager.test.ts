import { describe, expect, it } from 'vitest';
import { WELCOME_BONUS, applyWager, isExpired, wagerRequirement } from '@/domain/bonus/wager';

describe('wagerRequirement', () => {
  it('is the bonus amount times the multiplier', () => {
    expect(wagerRequirement(2_000, 5)).toBe(10_000);
  });

  it('is 100.00 for the welcome bonus', () => {
    expect(wagerRequirement(WELCOME_BONUS.amountCents, WELCOME_BONUS.wagerMultiplier)).toBe(10_000);
  });

  it('is zero for a zero bonus', () => {
    expect(wagerRequirement(0, 5)).toBe(0);
  });
});

describe('applyWager', () => {
  const requirement = 10_000;

  it('adds the stake to progress', () => {
    expect(applyWager({ wagerProgress: 0, wagerRequirement: requirement }, 3_000)).toEqual({
      wagerProgress: 3_000,
      completed: false,
    });
  });

  it('is not completed one cent short of the requirement', () => {
    expect(applyWager({ wagerProgress: 9_000, wagerRequirement: requirement }, 999)).toEqual({
      wagerProgress: 9_999,
      completed: false,
    });
  });

  it('is completed exactly on the requirement', () => {
    expect(applyWager({ wagerProgress: 9_000, wagerRequirement: requirement }, 1_000)).toEqual({
      wagerProgress: 10_000,
      completed: true,
    });
  });

  it('caps progress at the requirement', () => {
    expect(applyWager({ wagerProgress: 9_500, wagerRequirement: requirement }, 2_000)).toEqual({
      wagerProgress: 10_000,
      completed: true,
    });
  });

  it('stays completed when progress already met the requirement', () => {
    expect(applyWager({ wagerProgress: 10_000, wagerRequirement: requirement }, 500)).toEqual({
      wagerProgress: 10_000,
      completed: true,
    });
  });
});

describe('isExpired', () => {
  const now = new Date('2026-06-15T12:00:00.000Z');

  it('is false without an expiry date', () => {
    expect(isExpired(null, now)).toBe(false);
  });

  it('is true for a date in the past', () => {
    expect(isExpired(new Date('2026-06-15T11:59:59.999Z'), now)).toBe(true);
  });

  it('is true exactly at the expiry moment', () => {
    expect(isExpired(new Date(now.getTime()), now)).toBe(true);
  });

  it('is false for a date in the future', () => {
    expect(isExpired(new Date('2026-06-15T12:00:00.001Z'), now)).toBe(false);
  });

  it('compares with the current time by default', () => {
    expect(isExpired(new Date(Date.now() - 60_000))).toBe(true);
    expect(isExpired(new Date(Date.now() + 60_000))).toBe(false);
  });
});
