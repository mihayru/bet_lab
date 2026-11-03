export const Outcome = { Home: 'HOME', Draw: 'DRAW', Away: 'AWAY' } as const;
export type Outcome = (typeof Outcome)[keyof typeof Outcome];
export const OUTCOMES: readonly Outcome[] = [Outcome.Home, Outcome.Draw, Outcome.Away];

export const EventStatus = { Open: 'OPEN', Settled: 'SETTLED' } as const;
export type EventStatus = (typeof EventStatus)[keyof typeof EventStatus];

/** Settlement result of an event: one of the outcomes, or VOID (match abandoned). */
export const EVENT_RESULTS = ['HOME', 'DRAW', 'AWAY', 'VOID'] as const;
export type EventResult = (typeof EVENT_RESULTS)[number];

export const SelectionResult = {
  Pending: 'PENDING',
  Won: 'WON',
  Lost: 'LOST',
  Void: 'VOID',
} as const;
export type SelectionResult = (typeof SelectionResult)[keyof typeof SelectionResult];
