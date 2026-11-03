import bcrypt from 'bcryptjs';
import type { PrismaClient } from '@prisma/client';

// Relative imports only: this module also runs from prisma/seed.ts via tsx.
import { BonusStatus, WELCOME_BONUS, wagerRequirement } from '../bonus/wager';

export const DEMO_USER = {
  email: 'demo@betlab.dev',
  password: 'Password1',
  realBalanceCents: 10_000,
};

interface SeedEvent {
  league: string;
  homeTeam: string;
  awayTeam: string;
  hoursFromNow: number;
  odds: [home: number, draw: number, away: number];
}

const SEED_EVENTS: SeedEvent[] = [
  {
    league: 'Premier League',
    homeTeam: 'Arsenal',
    awayTeam: 'Chelsea',
    hoursFromNow: 3,
    odds: [1.95, 3.6, 3.9],
  },
  {
    league: 'Premier League',
    homeTeam: 'Liverpool',
    awayTeam: 'Everton',
    hoursFromNow: 5,
    odds: [1.45, 4.5, 6.75],
  },
  {
    league: 'Premier League',
    homeTeam: 'Brighton',
    awayTeam: 'Newcastle',
    hoursFromNow: 26,
    odds: [2.6, 3.4, 2.7],
  },
  {
    league: 'La Liga',
    homeTeam: 'Real Madrid',
    awayTeam: 'Sevilla',
    hoursFromNow: 8,
    odds: [1.4, 5.0, 7.5],
  },
  {
    league: 'La Liga',
    homeTeam: 'Valencia',
    awayTeam: 'Villarreal',
    hoursFromNow: 30,
    odds: [2.5, 3.25, 2.9],
  },
  {
    league: 'Serie A',
    homeTeam: 'Inter',
    awayTeam: 'Napoli',
    hoursFromNow: 27,
    odds: [2.1, 3.3, 3.5],
  },
  {
    league: 'Serie A',
    homeTeam: 'Roma',
    awayTeam: 'Lazio',
    hoursFromNow: 50,
    odds: [2.4, 3.2, 3.0],
  },
  {
    league: 'Bundesliga',
    homeTeam: 'Dortmund',
    awayTeam: 'Leipzig',
    hoursFromNow: 52,
    odds: [2.2, 3.7, 3.1],
  },
];

export interface SeedSummary {
  events: number;
  demoEmail: string;
}

/** Idempotent for events (skips if any exist); the demo user is upserted with a fresh balance. */
export async function seedDatabase(prisma: PrismaClient): Promise<SeedSummary> {
  if ((await prisma.event.count()) === 0) {
    const now = Date.now();
    for (const seed of SEED_EVENTS) {
      await prisma.event.create({
        data: {
          league: seed.league,
          homeTeam: seed.homeTeam,
          awayTeam: seed.awayTeam,
          startsAt: new Date(now + seed.hoursFromNow * 60 * 60 * 1000),
          selections: {
            create: [
              { outcome: 'HOME', odds: seed.odds[0] },
              { outcome: 'DRAW', odds: seed.odds[1] },
              { outcome: 'AWAY', odds: seed.odds[2] },
            ],
          },
        },
      });
    }
  }

  const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);
  const demo = await prisma.user.upsert({
    where: { email: DEMO_USER.email },
    update: { realBalance: DEMO_USER.realBalanceCents },
    create: { email: DEMO_USER.email, passwordHash, realBalance: DEMO_USER.realBalanceCents },
  });
  if ((await prisma.bonus.count({ where: { userId: demo.id } })) === 0) {
    await prisma.bonus.create({
      data: {
        userId: demo.id,
        status: BonusStatus.Available,
        amount: WELCOME_BONUS.amountCents,
        wagerMultiplier: WELCOME_BONUS.wagerMultiplier,
        wagerRequirement: wagerRequirement(
          WELCOME_BONUS.amountCents,
          WELCOME_BONUS.wagerMultiplier,
        ),
      },
    });
  }

  return { events: await prisma.event.count(), demoEmail: DEMO_USER.email };
}
