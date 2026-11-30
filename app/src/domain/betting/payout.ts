import { Bug, isBugEnabled } from '@/lib/bugs';
import { SelectionResult } from '@/domain/events/types';
import { BetStatus } from './types';

export interface LegOutcome {
  odds: number;
  result: string;
}

export interface Settlement {
  status: typeof BetStatus.Won | typeof BetStatus.Lost | typeof BetStatus.Void;
  payoutCents: number;
}

export function roundOdds(odds: number): number {
  return Math.round(odds * 100) / 100;
}

export function calculateTotalOdds(legOdds: number[]): number {
  return roundOdds(legOdds.reduce((total, odds) => total * odds, 1));
}

export function calculatePotentialPayout(stakeCents: number, totalOdds: number): number {
  return Math.round(stakeCents * totalOdds);
}

/**
 * Settles a bet as far as its leg results allow:
 * - any lost leg → LOST, payout 0, even while other legs are still pending;
 * - any pending leg (and none lost) → null, the bet stays open;
 * - every leg void → VOID, stake refunded;
 * - otherwise WON, void legs count as odds 1.0.
 */
export function settleLegs(legs: LegOutcome[], stakeCents: number): Settlement | null {
  const isMulti = legs.length > 1;
  const voidCountsAsLost = isMulti && isBugEnabled(Bug.MultiVoidLegLost);

  const lost = legs.some(
    (leg) =>
      leg.result === SelectionResult.Lost ||
      (voidCountsAsLost && leg.result === SelectionResult.Void),
  );
  if (lost) {
    return { status: BetStatus.Lost, payoutCents: 0 };
  }
  if (legs.some((leg) => leg.result === SelectionResult.Pending)) {
    return null;
  }

  const wonOdds = legs.filter((leg) => leg.result === SelectionResult.Won).map((leg) => leg.odds);
  if (wonOdds.length === 0) {
    return { status: BetStatus.Void, payoutCents: stakeCents };
  }
  return {
    status: BetStatus.Won,
    payoutCents: calculatePotentialPayout(stakeCents, calculateTotalOdds(wonOdds)),
  };
}
