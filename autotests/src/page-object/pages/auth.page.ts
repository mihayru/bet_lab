import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from '@base/base-page';
import type { ErrorCode } from '@shared/enums/error-code.enum';
import { assertion, step } from '@utils/decorators';

/** Login and sign-up share one form; the subclasses differ in path and title. */
export abstract class AuthPage extends BasePage {
  protected readonly root: Locator;
  protected abstract readonly title: string;
  private readonly _title: Locator;
  private readonly _emailInput: Locator;
  private readonly _passwordInput: Locator;
  private readonly _submitButton: Locator;
  private readonly _error: Locator;
  private readonly _switchLink: Locator;

  constructor(page: Page) {
    super(page);
    this.root = this.byTestId('auth-form');
    this._title = this.byTestId('auth-title');
    this._emailInput = this.byTestId('auth-email-input');
    this._passwordInput = this.byTestId('auth-password-input');
    this._submitButton = this.byTestId('auth-submit-button');
    this._error = this.byTestId('auth-error');
    this._switchLink = this.byTestId('auth-switch-link');
  }

  @step('Fill in credentials of {0}')
  public async fillCredentials(email: string, password: string): Promise<void> {
    await this._emailInput.fill(email);
    await this._passwordInput.fill(password);
  }

  @step('Submit the form')
  public async submit(): Promise<void> {
    await this._submitButton.click();
  }

  @step('Switch between login and sign-up')
  public async switchForm(): Promise<void> {
    await this._switchLink.click();
  }

  @assertion()
  public override async shouldBeOpened(): Promise<void> {
    await super.shouldBeOpened();
    await expect(this._title, 'Form title').toHaveText(this.title);
  }

  @assertion('Form error has code {0}')
  public async errorShouldHaveCode(code: ErrorCode): Promise<void> {
    await expect(this._error, 'Form error should be visible').toBeVisible();
    await expect(this._error, 'Form error code').toHaveAttribute('data-error-code', code);
  }
}
