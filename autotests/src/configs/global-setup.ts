import { request } from '@playwright/test';
import { TestApiClient } from '@features/setup';
import { logger } from '@utils/logger';
import { env } from './env';

/** Fails fast if the app is not in test mode, then resets data once for the whole run. */
export default async function globalSetup(): Promise<void> {
  const context = await request.newContext({ baseURL: env.BASE_URL });
  try {
    const testApi = new TestApiClient(context);

    const health = (await testApi.getHealth()).data;
    if (!health.testMode) {
      throw new Error(
        `${env.BASE_URL} is not running with TEST_MODE=true: the test API is unavailable`,
      );
    }
    if (health.bugs.length > 0) {
      logger.warn(`App runs in BUGGY mode, enabled bugs: ${health.bugs.join(', ')}`);
    }

    const reset = (await testApi.reset()).data;
    logger.info(`Test data reset, ${reset.events} seeded events`);
  } finally {
    await context.dispose();
  }
}
