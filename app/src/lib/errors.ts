export const ErrorCode = {
  ValidationError: 'VALIDATION_ERROR',
  Unauthorized: 'UNAUTHORIZED',
  InvalidCredentials: 'INVALID_CREDENTIALS',
  EmailTaken: 'EMAIL_TAKEN',
  NotFound: 'NOT_FOUND',
  InsufficientFunds: 'INSUFFICIENT_FUNDS',
  WithdrawalBlockedByWager: 'WITHDRAWAL_BLOCKED_BY_WAGER',
  StakeBelowMin: 'STAKE_BELOW_MIN',
  StakeAboveMax: 'STAKE_ABOVE_MAX',
  OddsChanged: 'ODDS_CHANGED',
  EventNotOpen: 'EVENT_NOT_OPEN',
  EventAlreadySettled: 'EVENT_ALREADY_SETTLED',
  SelectionsFromSameEvent: 'SELECTIONS_FROM_SAME_EVENT',
  BetNotOpen: 'BET_NOT_OPEN',
  BonusNotAvailable: 'BONUS_NOT_AVAILABLE',
  InternalError: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  INVALID_CREDENTIALS: 401,
  EMAIL_TAKEN: 409,
  NOT_FOUND: 404,
  INSUFFICIENT_FUNDS: 400,
  WITHDRAWAL_BLOCKED_BY_WAGER: 400,
  STAKE_BELOW_MIN: 400,
  STAKE_ABOVE_MAX: 400,
  ODDS_CHANGED: 409,
  EVENT_NOT_OPEN: 400,
  EVENT_ALREADY_SETTLED: 409,
  SELECTIONS_FROM_SAME_EVENT: 400,
  BET_NOT_OPEN: 409,
  BONUS_NOT_AVAILABLE: 409,
  INTERNAL_ERROR: 500,
};

export class DomainError extends Error {
  public readonly status: number;

  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'DomainError';
    this.status = STATUS_BY_CODE[code];
  }
}
