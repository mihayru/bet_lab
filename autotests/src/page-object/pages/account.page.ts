import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from '@base/base-page';
import { assertion, step } from '@utils/decorators';

/** A page only a logged-in player can see; a guest gets the `login-required` block instead. */
export abstract class AccountPage extends BasePage {
  private readonly _loginRequired: Locator;
  private readonly _loginRequiredLink: Locator;

  constructor(page: Page) {
    super(page);
    this._loginRequired = this.byTestId('login-required');
    this._loginRequiredLink = this.byTestId('login-required-link');
  }

  @step('Follow the login link of the login-required block')
  public async followLoginLink(): Promise<void> {
    await this._loginRequiredLink.click();
  }

  @assertion()
  public async loginShouldBeRequired(): Promise<void> {
    await expect(this._loginRequired, 'Login-required block should be visible').toBeVisible();
    await expect(
      this._loginRequiredLink,
      'Login-required block should link to login',
    ).toBeVisible();
    await expect(this.root, `${this.constructor.name} content should not be shown`).toHaveCount(0);
  }
}
