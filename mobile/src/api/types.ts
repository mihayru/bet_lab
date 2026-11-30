// Response DTOs, copied from the API (app/src/domain/**). Keep in sync by hand.

export interface UserDto {
  id: string;
  email: string;
  createdAt: string;
}

export interface AuthResult {
  user: UserDto;
  token: string;
}

export interface WalletDto {
  currency: string;
  realBalance: number;
  bonusBalance: number;
  totalBalance: number;
}

export interface SelectionDto {
  id: number;
  outcome: string;
  odds: number;
  result: string;
}

export interface EventDto {
  id: number;
  league: string;
  homeTeam: string;
  awayTeam: string;
  name: string;
  startsAt: string;
  status: string;
  result: string | null;
  market: { type: '1X2'; selections: SelectionDto[] };
}

export interface BetLegDto {
  selectionId: number;
  eventId: number;
  eventName: string;
  outcome: string;
  odds: number;
  result: string;
}

export interface BetDto {
  id: number;
  type: string;
  status: string;
  stake: number;
  stakeReal: number;
  stakeBonus: number;
  totalOdds: number;
  potentialPayout: number;
  payout: number | null;
  cashoutAmount: number | null;
  createdAt: string;
  settledAt: string | null;
  legs: BetLegDto[];
}

export interface HistoryPage {
  items: BetDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface BonusDto {
  id: number;
  type: string;
  status: string;
  amount: number;
  wagerMultiplier: number;
  wagerRequirement: number;
  wagerProgress: number;
  activatedAt: string | null;
  expiresAt: string | null;
}

export const BET_STATUSES = ['OPEN', 'WON', 'LOST', 'VOID', 'CASHED_OUT'] as const;
export type BetStatus = (typeof BET_STATUSES)[number];
