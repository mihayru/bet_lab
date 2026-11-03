import { test as base } from '@playwright/test';
import { AuthClient } from '@features/auth';
import { TestApiClient } from '@features/setup';
import { WalletClient } from '@features/wallet';

export interface ClientsFixture {
  authClient: AuthClient;
  walletClient: WalletClient;
  testApiClient: TestApiClient;
}

export const clientsTest = base.extend<ClientsFixture>({
  authClient: async ({ request }, use) => {
    await use(new AuthClient(request));
  },
  walletClient: async ({ request }, use) => {
    await use(new WalletClient(request));
  },
  testApiClient: async ({ request }, use) => {
    await use(new TestApiClient(request));
  },
});
