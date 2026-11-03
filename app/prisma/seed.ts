import { PrismaClient } from '@prisma/client';
import { seedDatabase } from '../src/domain/test-data/seed';

const prisma = new PrismaClient();

seedDatabase(prisma)
  .then((summary) => {
    console.log(`Seeded ${summary.events} events and demo user ${summary.demoEmail}`);
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
