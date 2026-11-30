import { Bug, isBugEnabled } from '@/lib/bugs';

export const HISTORY_PAGE_SIZE = 20;

/** Number of records to skip before the given 1-based page. */
export function pageOffset(page: number, pageSize: number = HISTORY_PAGE_SIZE): number {
  const offset = (page - 1) * pageSize;
  return isBugEnabled(Bug.HistoryPaginationSkip) && page > 1 ? offset + 1 : offset;
}
