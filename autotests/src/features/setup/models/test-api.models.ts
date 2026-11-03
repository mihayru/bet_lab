import { z } from 'zod';
import { UserSchema } from '@features/auth/models/auth.models';
import { BonusSchema } from '@features/bonus/models/bonus.models';
import { WalletSchema } from '@features/wallet/models/wallet.models';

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

export type Health = z.infer<typeof HealthSchema>;
export type Reset = z.infer<typeof ResetSchema>;
export type CreatePlayerRequest = z.input<typeof CreatePlayerRequestSchema>;
export type TestPlayer = z.infer<typeof TestPlayerSchema>;
