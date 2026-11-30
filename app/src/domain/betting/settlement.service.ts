import { z } from 'zod';
import { transaction } from '@/lib/db';
import { DomainError, ErrorCode } from '@/lib/errors';
import { creditBonusPart, expireBonusIfNeeded, recordWager } from '@/domain/bonus/bonus.service';
import { getEvent, type EventDto } from '@/domain/events/events.service';
import {
  EVENT_RESULTS,
  EventStatus,
  SelectionResult,
  type EventResult,
} from '@/domain/events/types';
import { splitPayout } from '@/domain/wallet/funds';
import { settleLegs } from './payout';
import { BetStatus } from './types';

export const settleEventSchema = z.object({ result: z.enum(EVENT_RESULTS) });

export interface SettlementSummary {
  event: EventDto;
  settledBetIds: number[];
}

function selectionResult(outcome: string, eventResult: EventResult): SelectionResult {
  if (eventResult === 'VOID') {
    return SelectionResult.Void;
  }
  return outcome === eventResult ? SelectionResult.Won : SelectionResult.Lost;
}

/**
 * Results an event and settles every open bet that can now be settled:
 * all legs resulted, or at least one leg lost.
 * Exposed only through the test API: there is no real feed provider.
 */
export async function settleEvent(
  eventId: number,
  result: EventResult,
): Promise<SettlementSummary> {
  const settledBetIds = await transaction(async (tx) => {
    const event = await tx.event.findUnique({
      where: { id: eventId },
      include: { selections: true },
    });
    if (!event) {
      throw new DomainError(ErrorCode.NotFound, `Event ${eventId} not found`);
    }
    if (event.status !== EventStatus.Open) {
      throw new DomainError(ErrorCode.EventAlreadySettled, `Event ${eventId} is already settled`);
    }

    await tx.event.update({
      where: { id: eventId },
      data: { status: EventStatus.Settled, result },
    });
    for (const selection of event.selections) {
      const legResult = selectionResult(selection.outcome, result);
      await tx.selection.update({ where: { id: selection.id }, data: { result: legResult } });
      await tx.betLeg.updateMany({
        where: { selectionId: selection.id },
        data: { result: legResult },
      });
    }

    const bets = await tx.bet.findMany({
      where: {
        status: BetStatus.Open,
        legs: { some: { selectionId: { in: event.selections.map((s) => s.id) } } },
      },
      include: { legs: true },
      orderBy: { id: 'asc' },
    });

    const settled: number[] = [];
    for (const bet of bets) {
      const settlement = settleLegs(bet.legs, bet.stake);
      if (!settlement) {
        continue;
      }
      await expireBonusIfNeeded(tx, bet.userId);

      const { status, payoutCents } = settlement;
      await tx.bet.update({
        where: { id: bet.id },
        data: { status, payout: payoutCents, settledAt: new Date() },
      });

      const { toReal, toBonus } = splitPayout(payoutCents, {
        fromReal: bet.stakeReal,
        fromBonus: bet.stakeBonus,
      });
      if (toReal > 0) {
        await tx.user.update({
          where: { id: bet.userId },
          data: { realBalance: { increment: toReal } },
        });
      }
      await creditBonusPart(tx, bet.userId, bet.bonusId, toBonus);

      // Void bets are refunds, they do not count towards the wager.
      if (status !== BetStatus.Void) {
        await recordWager(tx, bet.userId, bet.bonusId, bet.stake);
      }
      settled.push(bet.id);
    }
    return settled;
  });

  return { event: await getEvent(eventId), settledBetIds };
}
