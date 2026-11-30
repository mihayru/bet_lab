import { config } from './config';

/**
 * Deliberately seeded bugs, used to prove the test suite catches real defects.
 * BUGGY=true turns all of them on; BUGGY=MIN_STAKE_REJECTED,HISTORY_PAGINATION_SKIP picks some.
 * Keep README's "bug → test" table in sync with this list.
 */
export const Bug = {
  /** A stake of exactly the minimum limit is rejected as STAKE_BELOW_MIN. */
  MinStakeRejected: 'MIN_STAKE_REJECTED',
  /** Page 2 of bet history starts one record too late, so the 21st bet disappears. */
  HistoryPaginationSkip: 'HISTORY_PAGINATION_SKIP',
  /** Withdrawal is allowed while an active bonus wager is not yet completed. */
  WithdrawalIgnoresWager: 'WITHDRAWAL_IGNORES_WAGER',
  /** A void leg in a multi is treated as lost instead of odds 1.0. */
  MultiVoidLegLost: 'MULTI_VOID_LEG_LOST',
  /** Cash-out credits the whole amount to the real balance, even the bonus-funded part. */
  CashoutBonusToReal: 'CASHOUT_BONUS_TO_REAL',
} as const;

export type Bug = (typeof Bug)[keyof typeof Bug];

export function isBugEnabled(bug: Bug): boolean {
  const flag = config.buggy.trim();
  if (flag === 'true') {
    return true;
  }
  return flag
    .split(',')
    .map((item) => item.trim())
    .includes(bug);
}

export function enabledBugs(): Bug[] {
  return Object.values(Bug).filter(isBugEnabled);
}
