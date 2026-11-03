export const BetType = { Single: 'SINGLE', Multi: 'MULTI' } as const;
export type BetType = (typeof BetType)[keyof typeof BetType];

export const BetStatus = {
  Open: 'OPEN',
  Won: 'WON',
  Lost: 'LOST',
  Void: 'VOID',
  CashedOut: 'CASHED_OUT',
} as const;
export type BetStatus = (typeof BetStatus)[keyof typeof BetStatus];
export const BET_STATUSES = Object.values(BetStatus) as [BetStatus, ...BetStatus[]];
