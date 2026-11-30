import { Bug, isBugEnabled } from '@/lib/bugs';
import { SelectionResult } from '@/domain/events/types';
import { splitPayout, type PayoutSplit, type StakeSplit } from '@/domain/wallet/funds';

/** The bookmaker keeps 10% of the fair cash-out value. */
export const CASHOUT_FACTOR = 0.9;

export interface CashoutLeg {
  /** Odds fixed in the bet when it was placed. */
  odds: number;
  /** Current odds of the selection. */
  currentOdds: number;
  result: string;
}

/**
 * Cash-out value of an open bet, in cents:
 * stake × (placed odds of every non-void leg) ÷ (current odds of every unsettled leg) × 0.9.
 * Won legs stay in the numerator only, void legs drop out of both products.
 */
export function calculateCashout(stakeCents: number, legs: readonly CashoutLeg[]): number {
  const placedOdds = legs
    .filter((leg) => leg.result !== SelectionResult.Void)
    .reduce((total, leg) => total * leg.odds, 1);
  const currentOdds = legs
    .filter((leg) => leg.result === SelectionResult.Pending)
    .reduce((total, leg) => total * leg.currentOdds, 1);
  return Math.round(((stakeCents * placedOdds) / currentOdds) * CASHOUT_FACTOR);
}

/** Cash-out money goes back proportionally to the stake's source, like a settlement payout. */
export function splitCashout(amountCents: number, stake: StakeSplit): PayoutSplit {
  if (isBugEnabled(Bug.CashoutBonusToReal)) {
    return { toReal: amountCents, toBonus: 0 };
  }
  return splitPayout(amountCents, stake);
}
