import { z } from 'zod';

/** API money: non-negative decimal with at most two places, e.g. 12.5 or 0.01. */
export const MoneySchema = z.number().nonnegative().multipleOf(0.01);

export const IsoDateTimeSchema = z.iso.datetime();

export const CurrencySchema = z.literal('EUR');

/** Odds of a selection; the app accepts 1.01–1000 when creating an event or changing odds. */
export const OddsSchema = z.number().min(1.01).max(1000);
