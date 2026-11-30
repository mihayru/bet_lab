import { z } from 'zod';
import { prisma, transaction } from '@/lib/db';
import { DomainError, ErrorCode } from '@/lib/errors';
import { amountSchema, fromCents, toCents } from '@/lib/money';
import {
  creditBonusPart,
  expireBonusIfNeeded,
  findActiveBonus,
} from '@/domain/bonus/bonus.service';
import { EventStatus } from '@/domain/events/types';
import { splitStake } from '@/domain/wallet/funds';
import { BET_INCLUDE, currentCashoutCents, toBetDto, type BetDto } from './bet.mapper';
import { splitCashout } from './cashout';
import { checkStakeLimits, STAKE_LIMITS } from './limits';
import { calculatePotentialPayout, calculateTotalOdds } from './payout';
import { hasSelectionsFromSameEvent, MULTI_SELECTIONS } from './selections';
import { BetStatus, BetType } from './types';

export const placeBetSchema = z
  .object({
    type: z.enum([BetType.Single, BetType.Multi]).default(BetType.Single),
    stake: amountSchema,
    selections: z
      .array(
        z.object({
          selectionId: z.number().int().positive(),
          // The odds the player saw. If the price moved, placement fails with ODDS_CHANGED.
          odds: z.number().positive(),
        }),
      )
      .min(1),
  })
  .refine((bet) => bet.type !== BetType.Single || bet.selections.length === 1, {
    message: 'A single bet must have exactly one selection',
    path: ['selections'],
  })
  .refine(
    (bet) =>
      bet.type !== BetType.Multi ||
      (bet.selections.length >= MULTI_SELECTIONS.min &&
        bet.selections.length <= MULTI_SELECTIONS.max),
    {
      message: `A multi bet must have ${MULTI_SELECTIONS.min} to ${MULTI_SELECTIONS.max} selections`,
      path: ['selections'],
    },
  );

export type PlaceBetInput = z.infer<typeof placeBetSchema>;

export async function placeBet(userId: string, input: PlaceBetInput): Promise<BetDto> {
  const stakeCents = toCents(input.stake);
  const limitError = checkStakeLimits(stakeCents);
  if (limitError) {
    throw new DomainError(limitError, 'Stake is outside the allowed limits', {
      stake: input.stake,
      min: fromCents(STAKE_LIMITS.minCents),
      max: fromCents(STAKE_LIMITS.maxCents),
    });
  }

  return transaction(async (tx) => {
    const selectionIds = input.selections.map((s) => s.selectionId);
    const selections = await tx.selection.findMany({
      where: { id: { in: selectionIds } },
      include: { event: true },
    });

    const byId = new Map(selections.map((selection) => [selection.id, selection]));
    const picked = input.selections.map((requested) => {
      const selection = byId.get(requested.selectionId);
      if (!selection) {
        throw new DomainError(ErrorCode.NotFound, `Selection ${requested.selectionId} not found`);
      }
      return { requested, selection };
    });

    const eventIds = picked.map(({ selection }) => selection.eventId);
    if (hasSelectionsFromSameEvent(eventIds)) {
      throw new DomainError(
        ErrorCode.SelectionsFromSameEvent,
        'A bet can contain only one selection per event',
        { eventIds },
      );
    }

    for (const { requested, selection } of picked) {
      if (selection.event.status !== EventStatus.Open) {
        throw new DomainError(
          ErrorCode.EventNotOpen,
          `Event ${selection.eventId} is not open for betting`,
        );
      }
      if (selection.odds !== requested.odds) {
        throw new DomainError(
          ErrorCode.OddsChanged,
          'Odds have changed, please confirm the new price',
          {
            selectionId: selection.id,
            requestedOdds: requested.odds,
            currentOdds: selection.odds,
          },
        );
      }
    }

    await expireBonusIfNeeded(tx, userId);
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const split = splitStake(stakeCents, { real: user.realBalance, bonus: user.bonusBalance });
    const activeBonus = await findActiveBonus(tx, userId);

    await tx.user.update({
      where: { id: userId },
      data: {
        realBalance: { decrement: split.fromReal },
        bonusBalance: { decrement: split.fromBonus },
      },
    });

    const totalOdds = calculateTotalOdds(input.selections.map((s) => s.odds));
    const bet = await tx.bet.create({
      data: {
        userId,
        type: input.type,
        stake: stakeCents,
        stakeReal: split.fromReal,
        stakeBonus: split.fromBonus,
        totalOdds,
        potentialPayout: calculatePotentialPayout(stakeCents, totalOdds),
        bonusId: activeBonus?.id ?? null,
        legs: {
          create: input.selections.map((s) => ({ selectionId: s.selectionId, odds: s.odds })),
        },
      },
      include: BET_INCLUDE,
    });
    return toBetDto(bet);
  });
}

export async function getBet(userId: string, betId: number): Promise<BetDto> {
  const bet = await prisma.bet.findFirst({ where: { id: betId, userId }, include: BET_INCLUDE });
  if (!bet) {
    throw new DomainError(ErrorCode.NotFound, `Bet ${betId} not found`);
  }
  return toBetDto(bet);
}

/**
 * Closes an open bet early at its current cash-out value.
 * The money goes back proportionally to the stake's source; cash-out does not count towards the wager.
 */
export async function cashOut(userId: string, betId: number): Promise<BetDto> {
  return transaction(async (tx) => {
    const bet = await tx.bet.findFirst({ where: { id: betId, userId }, include: BET_INCLUDE });
    if (!bet) {
      throw new DomainError(ErrorCode.NotFound, `Bet ${betId} not found`);
    }
    if (bet.status !== BetStatus.Open) {
      throw new DomainError(
        ErrorCode.BetNotOpen,
        `Bet ${betId} is ${bet.status}, cannot cash out`,
        {
          status: bet.status,
        },
      );
    }

    await expireBonusIfNeeded(tx, userId);
    const amountCents = currentCashoutCents(bet);

    // The status guard makes a concurrent second cash-out a no-op instead of a double payout.
    const { count } = await tx.bet.updateMany({
      where: { id: bet.id, status: BetStatus.Open },
      data: { status: BetStatus.CashedOut, payout: amountCents, settledAt: new Date() },
    });
    if (count === 0) {
      throw new DomainError(ErrorCode.BetNotOpen, `Bet ${betId} is no longer open`);
    }

    const { toReal, toBonus } = splitCashout(amountCents, {
      fromReal: bet.stakeReal,
      fromBonus: bet.stakeBonus,
    });
    if (toReal > 0) {
      await tx.user.update({ where: { id: userId }, data: { realBalance: { increment: toReal } } });
    }
    await creditBonusPart(tx, userId, bet.bonusId, toBonus);

    return toBetDto(
      await tx.bet.findUniqueOrThrow({ where: { id: bet.id }, include: BET_INCLUDE }),
    );
  });
}
