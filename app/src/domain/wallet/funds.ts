import { DomainError, ErrorCode } from '@/lib/errors';
import { fromCents } from '@/lib/money';

export interface Balances {
  real: number;
  bonus: number;
}

export interface StakeSplit {
  fromReal: number;
  fromBonus: number;
}

export interface PayoutSplit {
  toReal: number;
  toBonus: number;
}

export const DEPOSIT_LIMITS = { minCents: 100, maxCents: 1_000_000 } as const;

/** Stakes are debited from real money first, the rest from bonus money. */
export function splitStake(stakeCents: number, balances: Balances): StakeSplit {
  const available = balances.real + balances.bonus;
  if (stakeCents > available) {
    throw new DomainError(ErrorCode.InsufficientFunds, 'Insufficient balance for this stake', {
      required: fromCents(stakeCents),
      available: fromCents(available),
    });
  }
  const fromReal = Math.min(stakeCents, balances.real);
  return { fromReal, fromBonus: stakeCents - fromReal };
}

/** Payouts and refunds go back proportionally to where the stake came from. */
export function splitPayout(payoutCents: number, stake: StakeSplit): PayoutSplit {
  const total = stake.fromReal + stake.fromBonus;
  if (total === 0 || stake.fromBonus === 0) {
    return { toReal: payoutCents, toBonus: 0 };
  }
  const toBonus = Math.round((payoutCents * stake.fromBonus) / total);
  return { toReal: payoutCents - toBonus, toBonus };
}
