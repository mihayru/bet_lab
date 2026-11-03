import { z } from 'zod';
import { CurrencySchema, MoneySchema } from '@shared/schemas/common.schema';

export const WalletSchema = z
  .strictObject({
    currency: CurrencySchema,
    realBalance: MoneySchema,
    bonusBalance: MoneySchema,
    totalBalance: MoneySchema,
  })
  .refine((w) => Math.abs(w.totalBalance - (w.realBalance + w.bonusBalance)) < 0.005, {
    message: 'totalBalance must equal realBalance + bonusBalance',
  });

export const AmountRequestSchema = z.object({ amount: z.number() });

export type Wallet = z.infer<typeof WalletSchema>;
export type AmountRequest = z.input<typeof AmountRequestSchema>;
