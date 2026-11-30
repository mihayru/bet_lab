/** Mirrors app/src/lib/errors.ts. An unknown code fails the error-envelope contract check. */
export enum ErrorCode {
  ValidationError = 'VALIDATION_ERROR',
  Unauthorized = 'UNAUTHORIZED',
  InvalidCredentials = 'INVALID_CREDENTIALS',
  EmailTaken = 'EMAIL_TAKEN',
  NotFound = 'NOT_FOUND',
  InsufficientFunds = 'INSUFFICIENT_FUNDS',
  WithdrawalBlockedByWager = 'WITHDRAWAL_BLOCKED_BY_WAGER',
  StakeBelowMin = 'STAKE_BELOW_MIN',
  StakeAboveMax = 'STAKE_ABOVE_MAX',
  OddsChanged = 'ODDS_CHANGED',
  EventNotOpen = 'EVENT_NOT_OPEN',
  EventAlreadySettled = 'EVENT_ALREADY_SETTLED',
  SelectionsFromSameEvent = 'SELECTIONS_FROM_SAME_EVENT',
  BetNotOpen = 'BET_NOT_OPEN',
  BonusNotAvailable = 'BONUS_NOT_AVAILABLE',
  InternalError = 'INTERNAL_ERROR',
}
