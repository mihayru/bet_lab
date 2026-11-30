import { expect, type Locator, type Page } from '@playwright/test';
import { BaseComponent } from '@base/base-component';
import type { BetStatus } from '@shared/enums/bet-status.enum';
import { assertion, step } from '@utils/decorators';
import { formatMoney, formatStatus } from '../format';

/** A bet in the history list, found by its `data-bet-id`. */
export class BetRow extends BaseComponent {
  private readonly _status: Locator;
  private readonly _stake: Locator;
  private readonly _cashoutButton: Locator;
  private readonly _cashoutError: Locator;

  constructor(
    page: Page,
    private readonly _betId: number,
  ) {
    super(page, page.locator(`[data-testid="bet-row"][data-bet-id="${_betId}"]`));
    this._status = this.byTestId('bet-row-status');
    this._stake = this.byTestId('bet-row-stake');
    this._cashoutButton = this.byTestId('bet-row-cashout-button');
    this._cashoutError = this.byTestId('bet-row-cashout-error');
  }

  @step('Cash out bet')
  public async cashOut(): Promise<void> {
    await this._cashoutButton.click();
  }

  @assertion('Bet is in the list')
  public async shouldBeVisible(): Promise<void> {
    await expect(this.root, `Bet ${this._betId} should be in the list`).toBeVisible();
  }

  @assertion('Bet is not in the list')
  public async shouldNotBeVisible(): Promise<void> {
    await expect(this.root, `Bet ${this._betId} should not be in the list`).toHaveCount(0);
  }

  @assertion('Bet status is {0}')
  public async statusShouldBe(status: BetStatus): Promise<void> {
    await expect(this.root, `Bet ${this._betId} status attribute`).toHaveAttribute(
      'data-status',
      status,
    );
    await expect(this._status, `Bet ${this._betId} status label`).toHaveText(formatStatus(status));
  }

  @assertion('Bet stake is {0}')
  public async stakeShouldBe(amount: number): Promise<void> {
    await expect(this._stake, `Bet ${this._betId} stake`).toHaveText(formatMoney(amount));
  }

  @assertion('Cash-out offer is {0}')
  public async cashoutAmountShouldBe(amount: number): Promise<void> {
    await expect(this._cashoutButton, `Bet ${this._betId} cash-out button`).toHaveText(
      `Cash out ${formatMoney(amount)}`,
    );
  }

  @assertion('Cash-out is not offered')
  public async cashoutShouldNotBeOffered(): Promise<void> {
    await expect(this._cashoutButton, `Bet ${this._betId} should have no cash-out`).toHaveCount(0);
    await expect(
      this._cashoutError,
      `Bet ${this._betId} should have no cash-out error`,
    ).toHaveCount(0);
  }
}
