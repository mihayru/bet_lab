import { z } from 'zod';
import { BetStatus } from '@shared/enums/bet-status.enum';
import { BetType } from '@shared/enums/bet-type.enum';
import { Outcome } from '@shared/enums/outcome.enum';
import { SelectionResult } from '@shared/enums/selection-result.enum';
import { IsoDateTimeSchema, MoneySchema, OddsSchema } from '@shared/schemas/common.schema';

export const BetLegSchema = z.strictObject({
  selectionId: z.number().int().positive(),
  eventId: z.number().int().positive(),
  eventName: z.string().min(1),
  outcome: z.enum(Outcome),
  /** Odds at placement; they do not follow later odds changes. */
  odds: OddsSchema,
  result: z.enum(SelectionResult),
});

export const BetSchema = z
  .strictObject({
    id: z.number().int().positive(),
    type: z.enum(BetType),
    status: z.enum(BetStatus),
    stake: MoneySchema,
    stakeReal: MoneySchema,
    stakeBonus: MoneySchema,
    totalOdds: z.number().min(1.01),
    potentialPayout: MoneySchema,
    payout: MoneySchema.nullable(),
    /** Current cash-out offer while the bet is OPEN, otherwise null. */
    cashoutAmount: MoneySchema.nullable(),
    createdAt: IsoDateTimeSchema,
    settledAt: IsoDateTimeSchema.nullable(),
    legs: z.array(BetLegSchema).min(1).max(10),
  })
  .refine((bet) => Math.abs(bet.stake - (bet.stakeReal + bet.stakeBonus)) < 0.005, {
    message: 'stake must equal stakeReal + stakeBonus',
  });

export const HistoryPageSchema = z.strictObject({
  items: z.array(BetSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().min(1),
});

export const PlaceBetRequestSchema = z.object({
  /** SINGLE when omitted. */
  type: z.enum(BetType).optional(),
  stake: z.number(),
  selections: z.array(
    z.object({
      selectionId: z.number(),
      /** The odds the player saw; a moved price fails with ODDS_CHANGED. */
      odds: z.number(),
    }),
  ),
});

export const HistoryQuerySchema = z.object({
  status: z.enum(BetStatus).optional(),
  /** 1 when omitted; 20 bets per page, newest first. */
  page: z.number().optional(),
});

export type BetLeg = z.infer<typeof BetLegSchema>;
export type Bet = z.infer<typeof BetSchema>;
export type HistoryPage = z.infer<typeof HistoryPageSchema>;
export type PlaceBetRequest = z.input<typeof PlaceBetRequestSchema>;
export type HistoryQuery = z.input<typeof HistoryQuerySchema>;
