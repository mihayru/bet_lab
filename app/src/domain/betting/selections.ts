/** A multi combines 2–10 selections; a single has exactly one. */
export const MULTI_SELECTIONS = { min: 2, max: 10 } as const;

/**
 * True when two selections share an event: either two outcomes of the same match
 * or the same selection repeated. A bet can contain at most one selection per event.
 */
export function hasSelectionsFromSameEvent(eventIds: readonly number[]): boolean {
  return new Set(eventIds).size !== eventIds.length;
}
