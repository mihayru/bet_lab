import { z } from 'zod';
import { EventResult } from '@shared/enums/event-result.enum';
import { EventStatus } from '@shared/enums/event-status.enum';
import { Outcome } from '@shared/enums/outcome.enum';
import { SelectionResult } from '@shared/enums/selection-result.enum';
import { IsoDateTimeSchema, OddsSchema } from '@shared/schemas/common.schema';

export const SelectionSchema = z.strictObject({
  id: z.number().int().positive(),
  outcome: z.enum(Outcome),
  odds: OddsSchema,
  result: z.enum(SelectionResult),
});

export const EventSchema = z.strictObject({
  id: z.number().int().positive(),
  league: z.string().min(1),
  homeTeam: z.string().min(1),
  awayTeam: z.string().min(1),
  name: z.string().min(1),
  startsAt: IsoDateTimeSchema,
  status: z.enum(EventStatus),
  result: z.enum(EventResult).nullable(),
  market: z.strictObject({
    type: z.literal('1X2'),
    selections: z.array(SelectionSchema).length(3),
  }),
});

export type Selection = z.infer<typeof SelectionSchema>;
export type Event = z.infer<typeof EventSchema>;

/** The event's selection for an outcome, e.g. `getSelection(event, Outcome.Home)`. */
export function getSelection(event: Event, outcome: Outcome): Selection {
  const selection = event.market.selections.find((s) => s.outcome === outcome);
  if (!selection) {
    throw new Error(`Event ${event.id} has no ${outcome} selection`);
  }
  return selection;
}
