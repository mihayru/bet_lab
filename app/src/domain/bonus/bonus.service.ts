import type { Bonus } from '@prisma/client';
import { transaction, type Tx } from '@/lib/db';
import { DomainError, ErrorCode } from '@/lib/errors';
import { fromCents } from '@/lib/money';
import { applyWager, BonusStatus, isExpired, WELCOME_BONUS, wagerRequirement } from './wager';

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

export function toBonusDto(bonus: Bonus): BonusDto {
  return {
    id: bonus.id,
    type: bonus.type,
    status: bonus.status,
    amount: fromCents(bonus.amount),
    wagerMultiplier: bonus.wagerMultiplier,
    wagerRequirement: fromCents(bonus.wagerRequirement),
    wagerProgress: fromCents(bonus.wagerProgress),
    activatedAt: bonus.activatedAt?.toISOString() ?? null,
    expiresAt: bonus.expiresAt?.toISOString() ?? null,
  };
}

export async function createWelcomeOffer(tx: Tx, userId: string): Promise<Bonus> {
  return tx.bonus.create({
    data: {
      userId,
      status: BonusStatus.Available,
      amount: WELCOME_BONUS.amountCents,
      wagerMultiplier: WELCOME_BONUS.wagerMultiplier,
      wagerRequirement: wagerRequirement(WELCOME_BONUS.amountCents, WELCOME_BONUS.wagerMultiplier),
    },
  });
}

/** Lazily expires the active bonus and burns the remaining bonus balance. Call before reading money state. */
export async function expireBonusIfNeeded(tx: Tx, userId: string): Promise<void> {
  const active = await tx.bonus.findFirst({ where: { userId, status: BonusStatus.Active } });
  if (active && isExpired(active.expiresAt)) {
    await tx.bonus.update({ where: { id: active.id }, data: { status: BonusStatus.Expired } });
    await tx.user.update({ where: { id: userId }, data: { bonusBalance: 0 } });
  }
}

export async function findActiveBonus(tx: Tx, userId: string): Promise<Bonus | null> {
  return tx.bonus.findFirst({ where: { userId, status: BonusStatus.Active } });
}

export async function listBonuses(userId: string): Promise<BonusDto[]> {
  const bonuses = await transaction(async (tx) => {
    await expireBonusIfNeeded(tx, userId);
    return tx.bonus.findMany({ where: { userId }, orderBy: { id: 'desc' } });
  });
  return bonuses.map(toBonusDto);
}

async function findOwnBonus(tx: Tx, userId: string, bonusId: number): Promise<Bonus> {
  const bonus = await tx.bonus.findFirst({ where: { id: bonusId, userId } });
  if (!bonus) {
    throw new DomainError(ErrorCode.NotFound, `Bonus ${bonusId} not found`);
  }
  return bonus;
}

export async function optIn(userId: string, bonusId: number): Promise<BonusDto> {
  return transaction(async (tx) => {
    await expireBonusIfNeeded(tx, userId);
    const bonus = await findOwnBonus(tx, userId, bonusId);
    if (bonus.status !== BonusStatus.Available) {
      throw new DomainError(ErrorCode.BonusNotAvailable, `Bonus is ${bonus.status}, cannot opt in`);
    }
    if (await findActiveBonus(tx, userId)) {
      throw new DomainError(ErrorCode.BonusNotAvailable, 'Another bonus is already active');
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + WELCOME_BONUS.validityDays * 24 * 60 * 60 * 1000);
    const updated = await tx.bonus.update({
      where: { id: bonus.id },
      data: { status: BonusStatus.Active, activatedAt: now, expiresAt },
    });
    await tx.user.update({
      where: { id: userId },
      data: { bonusBalance: { increment: bonus.amount } },
    });
    return toBonusDto(updated);
  });
}

/** Opting out of an active bonus burns the whole remaining bonus balance. */
export async function optOut(userId: string, bonusId: number): Promise<BonusDto> {
  return transaction(async (tx) => {
    await expireBonusIfNeeded(tx, userId);
    const bonus = await findOwnBonus(tx, userId, bonusId);
    if (bonus.status !== BonusStatus.Available && bonus.status !== BonusStatus.Active) {
      throw new DomainError(
        ErrorCode.BonusNotAvailable,
        `Bonus is ${bonus.status}, cannot opt out`,
      );
    }
    if (bonus.status === BonusStatus.Active) {
      await tx.user.update({ where: { id: userId }, data: { bonusBalance: 0 } });
    }
    const updated = await tx.bonus.update({
      where: { id: bonus.id },
      data: { status: BonusStatus.Forfeited },
    });
    return toBonusDto(updated);
  });
}

/**
 * Bonus-funded part of a payout or refund:
 * ACTIVE bonus → bonus balance; COMPLETED → real balance; FORFEITED/EXPIRED → burned.
 */
export async function creditBonusPart(
  tx: Tx,
  userId: string,
  bonusId: number | null,
  cents: number,
): Promise<void> {
  if (cents <= 0 || bonusId === null) {
    return;
  }
  const bonus = await tx.bonus.findUnique({ where: { id: bonusId } });
  if (bonus?.status === BonusStatus.Active) {
    await tx.user.update({ where: { id: userId }, data: { bonusBalance: { increment: cents } } });
  } else if (bonus?.status === BonusStatus.Completed) {
    await tx.user.update({ where: { id: userId }, data: { realBalance: { increment: cents } } });
  }
}

/** Counts a settled (won/lost) stake towards the wager; on completion bonus money becomes real. */
export async function recordWager(
  tx: Tx,
  userId: string,
  bonusId: number | null,
  stakeCents: number,
): Promise<void> {
  if (bonusId === null) {
    return;
  }
  const bonus = await tx.bonus.findUnique({ where: { id: bonusId } });
  if (bonus?.status !== BonusStatus.Active) {
    return;
  }

  const { wagerProgress, completed } = applyWager(bonus, stakeCents);
  await tx.bonus.update({
    where: { id: bonus.id },
    data: { wagerProgress, status: completed ? BonusStatus.Completed : BonusStatus.Active },
  });
  if (completed) {
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    await tx.user.update({
      where: { id: userId },
      data: { realBalance: { increment: user.bonusBalance }, bonusBalance: 0 },
    });
  }
}
