import { mergeTests } from '@playwright/test';
import { clientsTest } from './clients.fixture';
import { pagesTest } from './pages.fixture';
import { servicesTest } from './services.fixture';

/** The only place tests take `test` and `expect` from. */
export const test = mergeTests(clientsTest, servicesTest, pagesTest);
export { expect } from '@playwright/test';
