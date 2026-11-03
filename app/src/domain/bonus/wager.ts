export const BonusStatus = {
  Available: 'AVAILABLE',
  Active: 'ACTIVE',
  Completed: 'COMPLETED',
  Forfeited: 'FORFEITED',
  Expired: 'EXPIRED',
} as const;

export type BonusStatus = (typeof BonusStatus)[keyof typeof BonusStatus];

export const WELCOME_BONUS = {
  amountCents: 2_000,
  wagerMultiplier: 5,
  validityDays: 7,
} as const;

export interface WagerState {
  wagerProgress: number;
  wagerRequirement: number;
}

export interface WagerUpdate {
  wagerProgress: number;
  completed: boolean;
}

export function wagerRequirement(amountCents: number, multiplier: number): number {
  return amountCents * multiplier;
}

/** Adds a settled stake to wager progress. Progress never exceeds the requirement. */
export function applyWager(state: WagerState, stakeCents: number): WagerUpdate {
  const wagerProgress = Math.min(state.wagerRequirement, state.wagerProgress + stakeCents);
  return { wagerProgress, completed: wagerProgress >= state.wagerRequirement };
}

export function isExpired(expiresAt: Date | null, now: Date = new Date()): boolean {
  return expiresAt !== null && expiresAt.getTime() <= now.getTime();
}
