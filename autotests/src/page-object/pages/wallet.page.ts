import { expect, type Locator, type Page } from '@playwright/test';
import type { BonusStatus } from '@shared/enums/bonus-status.enum';
import type { ErrorCode } from '@shared/enums/error-code.enum';
import { assertion, step } from '@utils/decorators';
import { BonusCard } from '../components/bonus-card.component';
import { formatMoney } from '../format';
import { AccountPage } from './account.page';

export interface WalletBalances {
  real: number;
  bonus: number;
  total: number;
}

export class WalletPage extends AccountPage {
  protected readonly path = '/wallet';
  protected readonly root: Locator;
  private readonly _realBalance: Locator;
  private readonly _bonusBalance: Locator;
  private readonly _totalBalance: Locator;
  private readonly _success: Locator;
  private readonly _error: Locator;
  private readonly _depositInput: Locator;
  private readonly _depositButton: Locator;
  private readonly _withdrawInput: Locator;
  private readonly _withdrawButton: Locator;
  private readonly _bonusStatuses: Locator;

  constructor(page: Page) {
    super(page);
    this.root = this.byTestId('wallet-page');
    this._realBalance = this.byTestId('wallet-real-balance');
    this._bonusBalance = this.byTestId('wallet-bonus-balance');
    this._totalBalance = this.byTestId('wallet-total-balance');
    this._success = this.byTestId('wallet-success');
    this._error = this.byTestId('wallet-error');
    this._depositInput = this.byTestId('deposit-amount-input');
    this._depositButton = this.byTestId('deposit-submit-button');
    this._withdrawInput = this.byTestId('withdraw-amount-input');
    this._withdrawButton = this.byTestId('withdraw-submit-button');
    this._bonusStatuses = this.byTestId('bonus-list').getByTestId('bonus-status');
  }

  public bonusCard(bonusId: number): BonusCard {
    return new BonusCard(this.page, bonusId);
  }

  @step('Deposit {0} EUR')
  public async deposit(amount: number): Promise<void> {
    await this._depositInput.fill(String(amount));
    await this._depositButton.click();
  }

  @step('Withdraw {0} EUR')
  public async withdraw(amount: number): Promise<void> {
    await this._withdrawInput.fill(String(amount));
    await this._withdrawButton.click();
  }

  @assertion('Wallet balances are {0}')
  public async balancesShouldBe(expected: WalletBalances): Promise<void> {
    await this.realBalanceShouldBe(expected.real);
    await this.bonusBalanceShouldBe(expected.bonus);
    await expect(this._totalBalance, 'Wallet total balance').toHaveText(
      formatMoney(expected.total),
    );
  }

  @assertion('Wallet real balance is {0}')
  public async realBalanceShouldBe(amount: number): Promise<void> {
    await expect(this._realBalance, 'Wallet real balance').toHaveText(formatMoney(amount));
  }

  @assertion('Wallet bonus balance is {0}')
  public async bonusBalanceShouldBe(amount: number): Promise<void> {
    await expect(this._bonusBalance, 'Wallet bonus balance').toHaveText(formatMoney(amount));
  }

  @assertion('Wallet success message is "{0}"')
  public async successMessageShouldBe(text: string): Promise<void> {
    await expect(this._success, 'Wallet success message').toHaveText(text);
    await expect(this._error, 'No wallet error should be shown').toBeHidden();
  }

  @assertion('Wallet error has code {0}')
  public async errorShouldHaveCode(code: ErrorCode): Promise<void> {
    await expect(this._error, 'Wallet error should be visible').toBeVisible();
    await expect(this._error, 'Wallet error code').toHaveAttribute('data-error-code', code);
    await expect(this._success, 'No wallet success message should be shown').toBeHidden();
  }

  /** The whole bonus list, as statuses: `[AVAILABLE]` means exactly one available offer. */
  @assertion('Bonus list statuses are {0}')
  public async bonusStatusesShouldBe(statuses: BonusStatus[]): Promise<void> {
    await expect(this._bonusStatuses, 'Bonus list statuses').toHaveText(statuses);
  }
}
