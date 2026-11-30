import type { EventDto, SelectionDto } from '@/api/types';

/** One pick in the bet slip. The slip holds at most one pick per event. */
export interface SlipSelection {
  selectionId: number;
  eventId: number;
  outcome: string;
  odds: number;
  eventName: string;
}

export type BetType = 'SINGLE' | 'MULTI';

/**
 * Tapping a price: a picked price is removed, another price of the same event replaces
 * the earlier pick, a price of a new event is appended. Same rules as the website.
 */
export function toggleSelection(
  current: readonly SlipSelection[],
  event: EventDto,
  picked: SelectionDto,
): SlipSelection[] {
  if (current.some((item) => item.selectionId === picked.id)) {
    return current.filter((item) => item.selectionId !== picked.id);
  }
  const added: SlipSelection = {
    selectionId: picked.id,
    eventId: event.id,
    outcome: picked.outcome,
    odds: picked.odds,
    eventName: event.name,
  };
  const sameEvent = current.findIndex((item) => item.eventId === event.id);
  if (sameEvent === -1) {
    return [...current, added];
  }
  return current.map((item, index) => (index === sameEvent ? added : item));
}

export function betTypeOf(selections: readonly SlipSelection[]): BetType {
  return selections.length > 1 ? 'MULTI' : 'SINGLE';
}

/** Same rounding as the API and app/src/components/BetSlip.tsx: total odds to 2 decimals. */
export function totalOddsOf(selections: readonly SlipSelection[]): number {
  return Math.round(selections.reduce((total, item) => total * item.odds, 1) * 100) / 100;
}

/** Stake × total odds, rounded to the cent. 0 for an empty slip or a stake that is not > 0. */
export function potentialPayoutOf(selections: readonly SlipSelection[], stake: number): number {
  if (selections.length === 0 || !(stake > 0)) {
    return 0;
  }
  return Math.round(stake * totalOddsOf(selections) * 100) / 100;
}

/**
 * After ODDS_CHANGED: takes the current prices from a fresh list of events.
 * A pick whose selection is no longer in the list (event settled) keeps its old odds;
 * the API will reject it with its own error.
 */
export function applyCurrentOdds(
  selections: readonly SlipSelection[],
  events: readonly EventDto[],
): SlipSelection[] {
  const currentOdds = new Map<number, number>();
  for (const event of events) {
    for (const selection of event.market.selections) {
      currentOdds.set(selection.id, selection.odds);
    }
  }
  return selections.map((item) => ({
    ...item,
    odds: currentOdds.get(item.selectionId) ?? item.odds,
  }));
}
