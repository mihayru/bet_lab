import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { prisma, transaction } from '@/lib/db';
import { DomainError, ErrorCode } from '@/lib/errors';
import { amountSchema, toCents } from '@/lib/money';
import { hashPassword, toUserDto, type UserDto } from '@/domain/auth/auth.service';
import { signToken } from '@/domain/auth/token';
import { toBonusDto, type BonusDto } from '@/domain/bonus/bonus.service';
import { BonusStatus, WELCOME_BONUS, wagerRequirement } from '@/domain/bonus/wager';
import { toWalletDto, type WalletDto } from '@/domain/wallet/wallet.service';
import { seedDatabase } from './seed';

const nonNegativeAmount = amountSchema.refine((v) => v >= 0, { message: 'Amount must be >= 0' });

export const createPlayerSchema = z.object({
  email: z.email().optional(),
  password: z.string().min(1).optional(),
  realBalance: nonNegativeAmount.default(0),
  /** Omit for a player without any bonus. */
  bonus: z
    .object({
      status: z.enum([BonusStatus.Available, BonusStatus.Active]).default(BonusStatus.Active),
      amount: nonNegativeAmount.default(WELCOME_BONUS.amountCents / 100),
      wagerMultiplier: z.number().int().min(1).default(WELCOME_BONUS.wagerMultiplier),
      wagerProgress: nonNegativeAmount.default(0),
      /** Negative values create an already expired bonus. */
      expiresInHours: z.number().default(WELCOME_BONUS.validityDays * 24),
    })
    .optional(),
});

export type CreatePlayerInput = z.infer<typeof createPlayerSchema>;

export interface TestPlayerDto {
  user: UserDto;
  password: string;
  token: string;
  wallet: WalletDto;
  bonus: BonusDto | null;
}

/** Creates a ready-to-use player in one call, bypassing registration and deposits. */
export async function createPlayer(input: CreatePlayerInput): Promise<TestPlayerDto> {
  const email = (input.email ?? `player.${randomUUID()}@betlab.test`).toLowerCase();
  const password = input.password ?? `Pw${randomUUID().slice(0, 8)}1`;

  if (await prisma.user.findUnique({ where: { email } })) {
    throw new DomainError(ErrorCode.EmailTaken, 'A user with this email already exists');
  }
  const passwordHash = await hashPassword(password);

  const { user, bonus } = await transaction(async (tx) => {
    const bonusInput = input.bonus;
    const isActive = bonusInput?.status === BonusStatus.Active;
    const created = await tx.user.create({
      data: {
        email,
        passwordHash,
        realBalance: toCents(input.realBalance),
        bonusBalance: isActive ? toCents(bonusInput.amount) : 0,
      },
    });
    if (!bonusInput) {
      return { user: created, bonus: null };
    }
    const amount = toCents(bonusInput.amount);
    const now = Date.now();
    const createdBonus = await tx.bonus.create({
      data: {
        userId: created.id,
        status: bonusInput.status,
        amount,
        wagerMultiplier: bonusInput.wagerMultiplier,
        wagerRequirement: wagerRequirement(amount, bonusInput.wagerMultiplier),
        wagerProgress: toCents(bonusInput.wagerProgress),
        activatedAt: isActive ? new Date(now) : null,
        expiresAt: isActive ? new Date(now + bonusInput.expiresInHours * 60 * 60 * 1000) : null,
      },
    });
    return { user: created, bonus: createdBonus };
  });

  return {
    user: toUserDto(user),
    password,
    token: await signToken(user.id),
    wallet: toWalletDto(user),
    bonus: bonus ? toBonusDto(bonus) : null,
  };
}

/** Wipes all players and bets, restores seeded events. Run once per test run, never mid-suite. */
export async function resetDatabase(): Promise<{ events: number }> {
  await transaction(async (tx) => {
    await tx.betLeg.deleteMany();
    await tx.bet.deleteMany();
    await tx.bonus.deleteMany();
    await tx.user.deleteMany();
    await tx.selection.deleteMany();
    await tx.event.deleteMany();
  });
  const summary = await seedDatabase(prisma);
  return { events: summary.events };
}
