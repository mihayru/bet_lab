import { z } from 'zod';

/** API money: non-negative decimal with at most two places, e.g. 12.5 or 0.01. */
export const MoneySchema = z.number().nonnegative().multipleOf(0.01);

export const IsoDateTimeSchema = z.iso.datetime();

export const CurrencySchema = z.literal('EUR');
