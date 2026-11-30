import { test } from '@playwright/test';
import type { Player } from '@features/setup';
import { EventsPage, HistoryPage, LoginPage, RegisterPage, WalletPage } from '@page-object/pages';
import { servicesTest } from './services.fixture';

/** Name of the session cookie, see SESSION_COOKIE in app/src/domain/auth/session.ts. */
const SESSION_COOKIE = 'betlab_token';

export interface PagesFixture {
  eventsPage: EventsPage;
  loginPage: LoginPage;
  registerPage: RegisterPage;
  walletPage: WalletPage;
  historyPage: HistoryPage;
  /**
   * Logs a player created through the test API into the browser by setting the session cookie.
   * Only login and sign-up tests go through the form.
   */
  logInAs: (player: Player) => Promise<void>;
  /** A fresh player with €100.00 real balance and no bonus, already logged in in the browser. */
  loggedInPlayer: Player;
}

export const pagesTest = servicesTest.extend<PagesFixture>({
  eventsPage: async ({ page }, use) => {
    await use(new EventsPage(page));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  registerPage: async ({ page }, use) => {
    await use(new RegisterPage(page));
  },
  walletPage: async ({ page }, use) => {
    await use(new WalletPage(page));
  },
  historyPage: async ({ page }, use) => {
    await use(new HistoryPage(page));
  },
  logInAs: async ({ context, baseURL }, use) => {
    if (!baseURL) {
      throw new Error('baseURL is required to set the session cookie');
    }
    await use((player) =>
      test.step(`Log in as ${player.email} via session cookie`, () =>
        context.addCookies([
          {
            name: SESSION_COOKIE,
            value: player.token,
            url: baseURL,
            httpOnly: true,
            sameSite: 'Lax',
          },
        ])),
    );
  },
  loggedInPlayer: async ({ playerService, logInAs }, use) => {
    const player = await playerService.createPlayerWithBalance(100);
    await logInAs(player);
    await use(player);
  },
});
