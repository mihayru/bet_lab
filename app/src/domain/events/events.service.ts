import { z } from 'zod';
import type { Event, Selection } from '@prisma/client';
import { prisma } from '@/lib/db';
import { DomainError, ErrorCode } from '@/lib/errors';
import { EventStatus, OUTCOMES } from './types';

export const oddsSchema = z
  .number()
  .finite()
  .min(1.01, { error: 'Odds must be at least 1.01' })
  .max(1000, { error: 'Odds must be at most 1000' });

export const createEventSchema = z.object({
  league: z.string().min(1).default('Test League'),
  homeTeam: z.string().min(1).optional(),
  awayTeam: z.string().min(1).optional(),
  startsAt: z.iso.datetime().optional(),
  odds: z
    .object({ home: oddsSchema, draw: oddsSchema, away: oddsSchema })
    .default({ home: 2.1, draw: 3.4, away: 3.2 }),
});

export const updateOddsSchema = z.object({ odds: oddsSchema });

export interface SelectionDto {
  id: number;
  outcome: string;
  odds: number;
  result: string;
}

export interface EventDto {
  id: number;
  league: string;
  homeTeam: string;
  awayTeam: string;
  name: string;
  startsAt: string;
  status: string;
  result: string | null;
  market: { type: '1X2'; selections: SelectionDto[] };
}

type EventWithSelections = Event & { selections: Selection[] };

export function toEventDto(event: EventWithSelections): EventDto {
  const selections = [...event.selections].sort(
    (a, b) => OUTCOMES.indexOf(a.outcome as never) - OUTCOMES.indexOf(b.outcome as never),
  );
  return {
    id: event.id,
    league: event.league,
    homeTeam: event.homeTeam,
    awayTeam: event.awayTeam,
    name: `${event.homeTeam} vs ${event.awayTeam}`,
    startsAt: event.startsAt.toISOString(),
    status: event.status,
    result: event.result,
    market: {
      type: '1X2',
      selections: selections.map((s) => ({
        id: s.id,
        outcome: s.outcome,
        odds: s.odds,
        result: s.result,
      })),
    },
  };
}

export async function listOpenEvents(): Promise<EventDto[]> {
  const events = await prisma.event.findMany({
    where: { status: EventStatus.Open },
    include: { selections: true },
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
  });
  return events.map(toEventDto);
}

export async function getEvent(eventId: number): Promise<EventDto> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: { selections: true },
  });
  if (!event) {
    throw new DomainError(ErrorCode.NotFound, `Event ${eventId} not found`);
  }
  return toEventDto(event);
}

export async function createEvent(input: z.infer<typeof createEventSchema>): Promise<EventDto> {
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  const event = await prisma.event.create({
    data: {
      league: input.league,
      homeTeam: input.homeTeam ?? `Home ${suffix}`,
      awayTeam: input.awayTeam ?? `Away ${suffix}`,
      startsAt: input.startsAt
        ? new Date(input.startsAt)
        : new Date(Date.now() + 24 * 60 * 60 * 1000),
      selections: {
        create: [
          { outcome: 'HOME', odds: input.odds.home },
          { outcome: 'DRAW', odds: input.odds.draw },
          { outcome: 'AWAY', odds: input.odds.away },
        ],
      },
    },
    include: { selections: true },
  });
  return toEventDto(event);
}

/** Test-only odds movement, used to exercise ODDS_CHANGED on placement. */
export async function updateOdds(selectionId: number, odds: number): Promise<SelectionDto> {
  const selection = await prisma.selection.findUnique({ where: { id: selectionId } });
  if (!selection) {
    throw new DomainError(ErrorCode.NotFound, `Selection ${selectionId} not found`);
  }
  const updated = await prisma.selection.update({ where: { id: selectionId }, data: { odds } });
  return { id: updated.id, outcome: updated.outcome, odds: updated.odds, result: updated.result };
}
