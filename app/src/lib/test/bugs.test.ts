import { afterEach, describe, expect, it, vi } from 'vitest';
import { Bug, enabledBugs, isBugEnabled } from '@/lib/bugs';

const ALL_BUGS = Object.values(Bug);

describe('seeded bug flags', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('enables nothing when BUGGY is not set', () => {
    vi.stubEnv('BUGGY', undefined);
    expect(enabledBugs()).toEqual([]);
  });

  it('enables nothing when BUGGY=false', () => {
    vi.stubEnv('BUGGY', 'false');
    expect(enabledBugs()).toEqual([]);
    expect(isBugEnabled(Bug.MinStakeRejected)).toBe(false);
  });

  it('enables every bug when BUGGY=true', () => {
    vi.stubEnv('BUGGY', 'true');
    expect(enabledBugs()).toEqual(ALL_BUGS);
    for (const bug of ALL_BUGS) {
      expect(isBugEnabled(bug)).toBe(true);
    }
  });

  it('tolerates whitespace around true', () => {
    vi.stubEnv('BUGGY', '  true ');
    expect(enabledBugs()).toEqual(ALL_BUGS);
  });

  it('enables only the listed bugs from a comma-separated list with spaces', () => {
    vi.stubEnv('BUGGY', ' MIN_STAKE_REJECTED , HISTORY_PAGINATION_SKIP');
    expect(enabledBugs()).toEqual([Bug.MinStakeRejected, Bug.HistoryPaginationSkip]);
    expect(isBugEnabled(Bug.MinStakeRejected)).toBe(true);
    expect(isBugEnabled(Bug.HistoryPaginationSkip)).toBe(true);
    expect(isBugEnabled(Bug.CashoutBonusToReal)).toBe(false);
  });

  it('enables a single listed bug', () => {
    vi.stubEnv('BUGGY', 'CASHOUT_BONUS_TO_REAL');
    expect(enabledBugs()).toEqual([Bug.CashoutBonusToReal]);
  });

  it('ignores unknown names and wrong case', () => {
    vi.stubEnv('BUGGY', 'NOT_A_BUG,min_stake_rejected,TRUE');
    expect(enabledBugs()).toEqual([]);
  });

  it('reads BUGGY on every call', () => {
    vi.stubEnv('BUGGY', 'false');
    expect(isBugEnabled(Bug.MultiVoidLegLost)).toBe(false);
    vi.stubEnv('BUGGY', 'MULTI_VOID_LEG_LOST');
    expect(isBugEnabled(Bug.MultiVoidLegLost)).toBe(true);
  });
});
