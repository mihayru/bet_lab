import { describe, expect, it } from 'vitest';
import { STAKE_LIMITS, checkStakeLimits } from '@/domain/betting/limits';
import { ErrorCode } from '@/lib/errors';

describe('checkStakeLimits', () => {
  it('rejects 99 cents as below the minimum', () => {
    expect(checkStakeLimits(99)).toBe(ErrorCode.StakeBelowMin);
  });

  it('accepts exactly the minimum stake of 100 cents', () => {
    expect(checkStakeLimits(STAKE_LIMITS.minCents)).toBeNull();
  });

  it('accepts a stake between the limits', () => {
    expect(checkStakeLimits(5_000)).toBeNull();
  });

  it('accepts exactly the maximum stake of 100000 cents', () => {
    expect(checkStakeLimits(STAKE_LIMITS.maxCents)).toBeNull();
  });

  it('rejects 100001 cents as above the maximum', () => {
    expect(checkStakeLimits(100_001)).toBe(ErrorCode.StakeAboveMax);
  });

  it.each([0, -100])('rejects %d cents as below the minimum', (stake) => {
    expect(checkStakeLimits(stake)).toBe(ErrorCode.StakeBelowMin);
  });
});
