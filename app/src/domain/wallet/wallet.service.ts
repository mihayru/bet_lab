import { z } from 'zod';
import type { User } from '@prisma/client';
import { isBugEnabled, Bug } from '@/lib/bugs';
import { transaction } from '@/lib/db';
import { DomainError, ErrorCode } from '@/lib/errors';
import { CURRENCY, fromCents, positiveAmountSchema, toCents } from '@/lib/money';
import { expireBonusIfNeeded, findActiveBonus } from '@/domain/bonus/bonus.service';
import { DEPOSIT_LIMITS } from './funds';

const DEPOSIT_RANGE_MESSAGE = `Deposit must be between ${fromCents(DEPOSIT_LIMITS.minCents)} and ${fromCents(DEPOSIT_LIMITS.maxCents)}`;

export const depositSchema = z.object({
  amount: positiveAmountSchema.refine(
    (amount) =>
      toCents(amount) >= DEPOSIT_LIMITS.minCents && toCents(amount) <= DEPOSIT_LIMITS.maxCents,
    { message: DEPOSIT_RANGE_MESSAGE },
  ),
});

export const withdrawSchema = z.object({ amount: positiveAmountSchema });

export interface WalletDto {
  currency: string;
  realBalance: number;
  bonusBalance: number;
  totalBalance: number;
}

export function toWalletDto(user: Pick<User, 'realBalance' | 'bonusBalance'>): WalletDto {
  return {
    currency: CURRENCY,
    realBalance: fromCents(user.realBalance),
    bonusBalance: fromCents(user.bonusBalance),
    totalBalance: fromCents(user.realBalance + user.bonusBalance),
  };
}

export async function getWallet(userId: string): Promise<WalletDto> {
  return transaction(async (tx) => {
    await expireBonusIfNeeded(tx, userId);
    return toWalletDto(await tx.user.findUniqueOrThrow({ where: { id: userId } }));
  });
}

/** Fake payment provider: every deposit succeeds instantly. */
export async function deposit(userId: string, amount: number): Promise<WalletDto> {
  const user = await transaction((tx) =>
    tx.user.update({
      where: { id: userId },
      data: { realBalance: { increment: toCents(amount) } },
    }),
  );
  return toWalletDto(user);
}

/** Only real money is withdrawable, and only when no bonus wager is pending. */
export async function withdraw(userId: string, amount: number): Promise<WalletDto> {
  const cents = toCents(amount);
  return transaction(async (tx) => {
    await expireBonusIfNeeded(tx, userId);

    const activeBonus = await findActiveBonus(tx, userId);
    if (activeBonus && !isBugEnabled(Bug.WithdrawalIgnoresWager)) {
      throw new DomainError(
        ErrorCode.WithdrawalBlockedByWager,
        'Withdrawal is blocked until the bonus wager is completed',
        {
          wagerProgress: fromCents(activeBonus.wagerProgress),
          wagerRequirement: fromCents(activeBonus.wagerRequirement),
        },
      );
    }

    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    if (cents > user.realBalance) {
      throw new DomainError(
        ErrorCode.InsufficientFunds,
        'Insufficient real balance for withdrawal',
        {
          requested: amount,
          available: fromCents(user.realBalance),
        },
      );
    }
    const updated = await tx.user.update({
      where: { id: userId },
      data: { realBalance: { decrement: cents } },
    });
    return toWalletDto(updated);
  });
}
