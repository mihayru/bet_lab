import { z } from 'zod';
import { UserSchema } from '@features/auth/models/auth.models';
import { BonusSchema } from '@features/bonus/models/bonus.models';
import { EventSchema } from '@features/events/models/event.models';
import { WalletSchema } from '@features/wallet/models/wallet.models';
import { EventResult } from '@shared/enums/event-result.enum';

export const HealthSchema = z.strictObject({
  status: z.literal('ok'),
  testMode: z.boolean(),
  bugs: z.array(z.string()),
});

export const ResetSchema = z.strictObject({ events: z.number().int().nonnegative() });

export const CreatePlayerRequestSchema = z.object({
  email: z.string().optional(),
  password: z.string().optional(),
  realBalance: z.number().optional(),
  bonus: z
    .object({
      status: z.enum(['AVAILABLE', 'ACTIVE']).optional(),
      amount: z.number().optional(),
      wagerMultiplier: z.number().int().optional(),
      wagerProgress: z.number().optional(),
      /** Negative values create an already expired bonus. */
      expiresInHours: z.number().optional(),
    })
    .optional(),
});

export const TestPlayerSchema = z.strictObject({
  user: UserSchema,
  password: z.string().min(1),
  token: z.jwt(),
  wallet: WalletSchema,
  bonus: BonusSchema.nullable(),
});

export const CreateEventRequestSchema = z.object({
  /** 'Test League' when omitted. */
  league: z.string().optional(),
  /** Random team names when omitted. */
  homeTeam: z.string().optional(),
  awayTeam: z.string().optional(),
  /** ISO date-time; tomorrow when omitted. */
  startsAt: z.string().optional(),
  /** 2.10 / 3.40 / 3.20 when omitted. */
  odds: z.object({ home: z.number(), draw: z.number(), away: z.number() }).optional(),
});

export const SettleEventRequestSchema = z.object({ result: z.enum(EventResult) });

export const UpdateOddsRequestSchema = z.object({ odds: z.number() });

export const SettlementSchema = z.strictObject({
  event: EventSchema,
  /** Bets settled by this call; an open multi with other legs pending is not in the list. */
  settledBetIds: z.array(z.number().int().positive()),
});

export type Health = z.infer<typeof HealthSchema>;
export type Reset = z.infer<typeof ResetSchema>;
export type CreatePlayerRequest = z.input<typeof CreatePlayerRequestSchema>;
export type TestPlayer = z.infer<typeof TestPlayerSchema>;
export type CreateEventRequest = z.input<typeof CreateEventRequestSchema>;
export type SettleEventRequest = z.input<typeof SettleEventRequestSchema>;
export type UpdateOddsRequest = z.input<typeof UpdateOddsRequestSchema>;
export type Settlement = z.infer<typeof SettlementSchema>;
