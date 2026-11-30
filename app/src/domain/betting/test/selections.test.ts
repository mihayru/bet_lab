import { describe, expect, it } from 'vitest';
import { hasSelectionsFromSameEvent } from '@/domain/betting/selections';

describe('hasSelectionsFromSameEvent', () => {
  it.each([
    ['an empty list', []],
    ['a single selection', [1]],
    ['distinct events', [1, 2, 3]],
  ])('is false for %s', (_name, eventIds) => {
    expect(hasSelectionsFromSameEvent(eventIds)).toBe(false);
  });

  it.each([
    ['two selections of one event', [7, 7]],
    ['a repeated event among others', [1, 2, 3, 2]],
    ['the duplicate at both ends', [5, 1, 2, 5]],
  ])('is true for %s', (_name, eventIds) => {
    expect(hasSelectionsFromSameEvent(eventIds)).toBe(true);
  });
});
