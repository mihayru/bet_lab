import { expect, type Locator, type Page } from '@playwright/test';
import { BaseComponent } from '@base/base-component';
import type { BonusStatus } from '@shared/enums/bonus-status.enum';
import { assertion, step } from '@utils/decorators';

/** A bonus on the wallet page, found by its `data-bonus-id`. */
export class BonusCard extends BaseComponent {
  private readonly _status: Locator;
  private readonly _optInButton: Locator;
  private readonly _optOutButton: Locator;
  private readonly _wagerProgress: Locator;

  constructor(
    page: Page,
    private readonly _bonusId: number,
  ) {
    super(page, page.locator(`[data-testid="bonus-card"][data-bonus-id="${_bonusId}"]`));
    this._status = this.byTestId('bonus-status');
    this._optInButton = this.byTestId('bonus-opt-in-button');
    this._optOutButton = this.byTestId('bonus-opt-out-button');
    this._wagerProgress = this.byTestId('bonus-wager-progress');
  }

  @step('Opt in to the bonus')
  public async optIn(): Promise<void> {
    await this._optInButton.click();
  }

  @step('Opt out of the bonus')
  public async optOut(): Promise<void> {
    await this._optOutButton.click();
  }

  @assertion('Bonus status is {0}')
  public async statusShouldBe(status: BonusStatus): Promise<void> {
    await expect(this.root, `Bonus ${this._bonusId} status attribute`).toHaveAttribute(
      'data-status',
      status,
    );
    await expect(this._status, `Bonus ${this._bonusId} status label`).toHaveText(status);
  }

  @assertion('Bonus wager progress is shown')
  public async wagerProgressShouldBeShown(): Promise<void> {
    await expect(this._wagerProgress, `Bonus ${this._bonusId} wager progress`).toBeVisible();
    await expect(this._optInButton, 'Opt-in should no longer be offered').toHaveCount(0);
  }
}
