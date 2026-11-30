import { describe, expect, it } from 'vitest';
import type { EventDto } from '@/api/types';
import {
  applyCurrentOdds,
  betTypeOf,
  potentialPayoutOf,
  toggleSelection,
  totalOddsOf,
  type SlipSelection,
} from './slip';

function event(id: number, odds: [number, number, number]): EventDto {
  const outcomes = ['HOME', 'DRAW', 'AWAY'];
  return {
    id,
    league: 'Test League',
    homeTeam: `Home ${id}`,
    awayTeam: `Away ${id}`,
    name: `Home ${id} vs Away ${id}`,
    startsAt: '2026-12-01T18:00:00.000Z',
    status: 'OPEN',
    result: null,
    market: {
      type: '1X2',
      selections: outcomes.map((outcome, index) => ({
        id: id * 10 + index,
        outcome,
        odds: odds[index],
        result: 'PENDING',
      })),
    },
  };
}

function pick(eventId: number, odds: number, selectionId = eventId * 10): SlipSelection {
  return { selectionId, eventId, outcome: 'HOME', odds, eventName: `Event ${eventId}` };
}

describe('toggleSelection', () => {
  const first = event(1, [2.1, 3.4, 3.2]);
  const second = event(2, [1.5, 4, 6]);

  it('adds a price of a new event', () => {
    const slip = toggleSelection([], first, first.market.selections[0]);
    expect(slip).toEqual([
      { selectionId: 10, eventId: 1, outcome: 'HOME', odds: 2.1, eventName: first.name },
    ]);
  });

  it('removes a price that is already picked', () => {
    const slip = toggleSelection([], first, first.market.selections[0]);
    expect(toggleSelection(slip, first, first.market.selections[0])).toEqual([]);
  });

  it('replaces the pick of the same event in place', () => {
    let slip = toggleSelection([], first, first.market.selections[0]);
    slip = toggleSelection(slip, second, second.market.selections[0]);
    slip = toggleSelection(slip, first, first.market.selections[2]);
    expect(slip.map((item) => [item.eventId, item.outcome])).toEqual([
      [1, 'AWAY'],
      [2, 'HOME'],
    ]);
  });
});

describe('betTypeOf', () => {
  it('is SINGLE for one pick and MULTI for two or more', () => {
    expect(betTypeOf([pick(1, 2)])).toBe('SINGLE');
    expect(betTypeOf([pick(1, 2), pick(2, 3)])).toBe('MULTI');
  });
});

describe('totalOddsOf', () => {
  it('multiplies the odds and rounds to 2 decimals', () => {
    // 2.15 × 3.35 × 1.87 = 13.468...
    expect(totalOddsOf([pick(1, 2.15), pick(2, 3.35), pick(3, 1.87)])).toBe(13.47);
  });

  it('is 1 for an empty slip', () => {
    expect(totalOddsOf([])).toBe(1);
  });
});

describe('potentialPayoutOf', () => {
  it('is stake × rounded total odds, rounded to the cent', () => {
    // total odds 13.47 (not 13.468...), 3.33 × 13.47 = 44.8551
    expect(potentialPayoutOf([pick(1, 2.15), pick(2, 3.35), pick(3, 1.87)], 3.33)).toBe(44.86);
  });

  it('is 0 without picks or without a positive stake', () => {
    expect(potentialPayoutOf([], 10)).toBe(0);
    expect(potentialPayoutOf([pick(1, 2)], 0)).toBe(0);
    expect(potentialPayoutOf([pick(1, 2)], Number.NaN)).toBe(0);
  });
});

describe('applyCurrentOdds', () => {
  it('takes the current price of every pick and keeps picks that are gone', () => {
    const slip = [pick(1, 2.1, 10), pick(9, 5, 90)];
    const updated = applyCurrentOdds(slip, [event(1, [2.4, 3.4, 3.2])]);
    expect(updated.map((item) => item.odds)).toEqual([2.4, 5]);
  });
});
