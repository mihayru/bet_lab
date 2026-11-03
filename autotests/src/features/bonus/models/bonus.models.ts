import { z } from 'zod';
import { BonusStatus } from '@shared/enums/bonus-status.enum';
import { IsoDateTimeSchema, MoneySchema } from '@shared/schemas/common.schema';

export const BonusSchema = z.strictObject({
  id: z.number().int().positive(),
  type: z.literal('WELCOME'),
  status: z.enum(BonusStatus),
  amount: MoneySchema,
  wagerMultiplier: z.number().int().positive(),
  wagerRequirement: MoneySchema,
  wagerProgress: MoneySchema,
  activatedAt: IsoDateTimeSchema.nullable(),
  expiresAt: IsoDateTimeSchema.nullable(),
});

export type Bonus = z.infer<typeof BonusSchema>;
