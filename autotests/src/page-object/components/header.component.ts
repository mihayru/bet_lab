import { expect, type Locator, type Page } from '@playwright/test';
import { BaseComponent } from '@base/base-component';
import { assertion, step } from '@utils/decorators';
import { formatMoney } from '../format';

export class Header extends BaseComponent {
  private readonly _realBalance: Locator;
  private readonly _bonusBalance: Locator;
  private readonly _userEmail: Locator;
  private readonly _logoutButton: Locator;
  private readonly _loginLink: Locator;
  private readonly _registerLink: Locator;
  private readonly _historyLink: Locator;
  private readonly _walletLink: Locator;
  private readonly _eventsLink: Locator;

  constructor(page: Page) {
    super(page, page.getByTestId('header'));
    this._realBalance = this.byTestId('header-real-balance');
    this._bonusBalance = this.byTestId('header-bonus-balance');
    this._userEmail = this.byTestId('header-user-email');
    this._logoutButton = this.byTestId('logout-button');
    this._loginLink = this.byTestId('login-link');
    this._registerLink = this.byTestId('register-link');
    this._historyLink = this.byTestId('nav-history');
    this._walletLink = this.byTestId('nav-wallet');
    this._eventsLink = this.byTestId('nav-events');
  }

  @step('Open events from the header')
  public async openEvents(): Promise<void> {
    await this._eventsLink.click();
  }

  @step('Open wallet from the header')
  public async openWallet(): Promise<void> {
    await this._walletLink.click();
  }

  @step('Open bet history from the header')
  public async openHistory(): Promise<void> {
    await this._historyLink.click();
  }

  @step('Log out')
  public async logOut(): Promise<void> {
    await this._logoutButton.click();
  }

  /** The account area renders once the client session has loaded: a guest gets login links. */
  @assertion('Header session is loaded')
  public async shouldBeLoaded(): Promise<void> {
    await expect(
      this._loginLink.or(this._logoutButton),
      'Header should show either the login link or the logout button',
    ).toBeVisible();
  }

  @assertion('Header shows player {0}')
  public async userShouldBeLoggedIn(email: string): Promise<void> {
    await expect(this._logoutButton, 'Logout button should be visible').toBeVisible();
    // On narrow screens the email is hidden by CSS but stays in the DOM.
    await expect(this._userEmail, 'Header should show the player email').toHaveText(email);
  }

  @assertion('Header shows a guest')
  public async guestShouldBeShown(): Promise<void> {
    await expect(this._loginLink, 'Login link should be visible').toBeVisible();
    await expect(this._registerLink, 'Sign-up link should be visible').toBeVisible();
  }

  @assertion('Header real balance is {0}')
  public async realBalanceShouldBe(amount: number): Promise<void> {
    await expect(this._realBalance, 'Header real balance').toHaveText(formatMoney(amount));
  }

  @assertion('Header bonus balance is {0}')
  public async bonusBalanceShouldBe(amount: number): Promise<void> {
    await expect(this._bonusBalance, 'Header bonus balance').toHaveText(
      `+${formatMoney(amount)} bonus`,
    );
  }
}
