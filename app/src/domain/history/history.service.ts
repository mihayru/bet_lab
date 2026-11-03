import { z } from 'zod';
import { Bug, isBugEnabled } from '@/lib/bugs';
import { prisma } from '@/lib/db';
import { BET_INCLUDE, toBetDto, type BetDto } from '@/domain/betting/bet.mapper';
import { BET_STATUSES } from '@/domain/betting/types';

export const HISTORY_PAGE_SIZE = 20;

export const historyQuerySchema = z.object({
  status: z.enum(BET_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export type HistoryQuery = z.infer<typeof historyQuerySchema>;

export interface HistoryPage {
  items: BetDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

function offsetFor(page: number): number {
  const offset = (page - 1) * HISTORY_PAGE_SIZE;
  return isBugEnabled(Bug.HistoryPaginationSkip) && page > 1 ? offset + 1 : offset;
}

/** Newest first; id breaks ties for bets created in the same millisecond. */
export async function getHistory(userId: string, query: HistoryQuery): Promise<HistoryPage> {
  const where = { userId, ...(query.status ? { status: query.status } : {}) };
  const [total, bets] = await Promise.all([
    prisma.bet.count({ where }),
    prisma.bet.findMany({
      where,
      include: BET_INCLUDE,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: offsetFor(query.page),
      take: HISTORY_PAGE_SIZE,
    }),
  ]);

  return {
    items: bets.map(toBetDto),
    page: query.page,
    pageSize: HISTORY_PAGE_SIZE,
    total,
    totalPages: Math.max(1, Math.ceil(total / HISTORY_PAGE_SIZE)),
  };
}
