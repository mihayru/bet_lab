import { test as base } from '@playwright/test';
import { AuthClient } from '@features/auth';
import { BetsClient } from '@features/bets';
import { BonusClient } from '@features/bonus';
import { EventsClient } from '@features/events';
import { TestApiClient } from '@features/setup';
import { WalletClient } from '@features/wallet';

export interface ClientsFixture {
  authClient: AuthClient;
  walletClient: WalletClient;
  bonusClient: BonusClient;
  eventsClient: EventsClient;
  betsClient: BetsClient;
  testApiClient: TestApiClient;
}

export const clientsTest = base.extend<ClientsFixture>({
  authClient: async ({ request }, use) => {
    await use(new AuthClient(request));
  },
  walletClient: async ({ request }, use) => {
    await use(new WalletClient(request));
  },
  bonusClient: async ({ request }, use) => {
    await use(new BonusClient(request));
  },
  eventsClient: async ({ request }, use) => {
    await use(new EventsClient(request));
  },
  betsClient: async ({ request }, use) => {
    await use(new BetsClient(request));
  },
  testApiClient: async ({ request }, use) => {
    await use(new TestApiClient(request));
  },
});
