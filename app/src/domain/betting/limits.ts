import { Bug, isBugEnabled } from '@/lib/bugs';
import { ErrorCode } from '@/lib/errors';

export const STAKE_LIMITS = { minCents: 100, maxCents: 100_000 } as const;

export type StakeLimitError = typeof ErrorCode.StakeBelowMin | typeof ErrorCode.StakeAboveMax;

/** Both limits are inclusive: min and max themselves are valid stakes. */
export function checkStakeLimits(stakeCents: number): StakeLimitError | null {
  const belowMin = isBugEnabled(Bug.MinStakeRejected)
    ? stakeCents <= STAKE_LIMITS.minCents
    : stakeCents < STAKE_LIMITS.minCents;
  if (belowMin) {
    return ErrorCode.StakeBelowMin;
  }
  if (stakeCents > STAKE_LIMITS.maxCents) {
    return ErrorCode.StakeAboveMax;
  }
  return null;
}
