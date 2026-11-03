import { mergeTests } from '@playwright/test';
import { clientsTest } from './clients.fixture';
import { servicesTest } from './services.fixture';

/** The only place tests take `test` and `expect` from. Page and flow fixtures join this merge later. */
export const test = mergeTests(clientsTest, servicesTest);
export { expect } from '@playwright/test';
