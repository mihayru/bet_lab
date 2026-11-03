import type { Bet, BetLeg, Event, Selection } from '@prisma/client';
import { fromCents } from '@/lib/money';

export const BET_INCLUDE = {
  legs: { include: { selection: { include: { event: true } } }, orderBy: { id: 'asc' } },
} as const;

export type BetWithLegs = Bet & {
  legs: (BetLeg & { selection: Selection & { event: Event } })[];
};

export interface BetLegDto {
  selectionId: number;
  eventId: number;
  eventName: string;
  outcome: string;
  odds: number;
  result: string;
}

export interface BetDto {
  id: number;
  type: string;
  status: string;
  stake: number;
  stakeReal: number;
  stakeBonus: number;
  totalOdds: number;
  potentialPayout: number;
  payout: number | null;
  createdAt: string;
  settledAt: string | null;
  legs: BetLegDto[];
}

export function toBetDto(bet: BetWithLegs): BetDto {
  return {
    id: bet.id,
    type: bet.type,
    status: bet.status,
    stake: fromCents(bet.stake),
    stakeReal: fromCents(bet.stakeReal),
    stakeBonus: fromCents(bet.stakeBonus),
    totalOdds: bet.totalOdds,
    potentialPayout: fromCents(bet.potentialPayout),
    payout: bet.payout === null ? null : fromCents(bet.payout),
    createdAt: bet.createdAt.toISOString(),
    settledAt: bet.settledAt?.toISOString() ?? null,
    legs: bet.legs.map((leg) => ({
      selectionId: leg.selectionId,
      eventId: leg.selection.eventId,
      eventName: `${leg.selection.event.homeTeam} vs ${leg.selection.event.awayTeam}`,
      outcome: leg.selection.outcome,
      odds: leg.odds,
      result: leg.result,
    })),
  };
}
