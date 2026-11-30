import { describe, expect, it } from 'vitest';
import { HISTORY_PAGE_SIZE, pageOffset } from '@/domain/history/pagination';

describe('pageOffset', () => {
  it('uses pages of 20 bets', () => {
    expect(HISTORY_PAGE_SIZE).toBe(20);
  });

  it('starts page 1 at the first record', () => {
    expect(pageOffset(1)).toBe(0);
  });

  it('starts page 2 right after the first 20 records', () => {
    expect(pageOffset(2)).toBe(20);
  });

  it('starts page 3 after 40 records', () => {
    expect(pageOffset(3)).toBe(40);
  });

  it('honours a custom page size', () => {
    expect(pageOffset(4, 5)).toBe(15);
  });
});
