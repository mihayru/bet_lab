import { expect, type Locator, type Page } from '@playwright/test';
import { BaseComponent } from '@base/base-component';
import { BetType } from '@shared/enums/bet-type.enum';
import type { ErrorCode } from '@shared/enums/error-code.enum';
import type { Outcome } from '@shared/enums/outcome.enum';
import { assertion, step } from '@utils/decorators';
import { formatMoney, formatOdds } from '../format';

export interface SlipSelectionView {
  eventName: string;
  outcome: Outcome;
  odds: number;
}

/**
 * The bet slip. On screens up to 768px it is docked at the bottom, collapsed,
 * and opens with `bet-slip-toggle`; on desktop it is always open.
 * Every method takes care of that, so tests never check the device.
 */
export class BetSlip extends BaseComponent {
  private readonly _toggle: Locator;
  private readonly _body: Locator;
  private readonly _count: Locator;
  private readonly _empty: Locator;
  private readonly _selections: Locator;
  private readonly _betType: Locator;
  private readonly _totalOdds: Locator;
  private readonly _stakeInput: Locator;
  private readonly _potentialPayout: Locator;
  private readonly _placeButton: Locator;
  private readonly _loginPrompt: Locator;
  private readonly _success: Locator;
  private readonly _error: Locator;

  constructor(page: Page) {
    super(page, page.getByTestId('bet-slip'));
    this._toggle = this.byTestId('bet-slip-toggle');
    this._body = this.byTestId('bet-slip-body');
    this._count = this.byTestId('bet-slip-count');
    this._empty = this.byTestId('bet-slip-empty');
    this._selections = this.byTestId('bet-slip-selection');
    this._betType = this.byTestId('bet-slip-bet-type');
    this._totalOdds = this.byTestId('bet-slip-total-odds');
    this._stakeInput = this.byTestId('bet-slip-stake-input');
    this._potentialPayout = this.byTestId('bet-slip-potential-payout');
    this._placeButton = this.byTestId('bet-slip-place-button');
    this._loginPrompt = this.byTestId('bet-slip-login-prompt');
    this._success = this.byTestId('bet-slip-success');
    this._error = this.byTestId('bet-slip-error');
  }

  /** Opens the docked slip on a narrow screen; on desktop the body is already visible. */
  @step('Expand bet slip')
  public async expand(): Promise<void> {
    if (!(await this._body.isVisible())) {
      await this._toggle.click();
      await expect(this._toggle, 'Bet slip toggle should be expanded').toHaveAttribute(
        'aria-expanded',
        'true',
      );
    }
    await expect(this._body, 'Bet slip body should be visible').toBeVisible();
  }

  /** Closes the docked slip so it does not cover the events; a no-op on desktop. */
  @step('Collapse bet slip')
  public async collapse(): Promise<void> {
    if ((await this._toggle.getAttribute('aria-expanded')) === 'true') {
      await this._toggle.click();
      await expect(this._toggle, 'Bet slip toggle should be collapsed').toHaveAttribute(
        'aria-expanded',
        'false',
      );
    }
  }

  @step('Enter stake {0}')
  public async enterStake(stake: number): Promise<void> {
    await this.expand();
    await this._stakeInput.fill(String(stake));
  }

  @step('Click Place bet')
  public async clickPlaceBet(): Promise<void> {
    await this.expand();
    await this._placeButton.click();
  }

  @step('Place bet with stake {0}')
  public async placeBet(stake: number): Promise<void> {
    await this.enterStake(stake);
    await this.clickPlaceBet();
  }

  @step('Remove selection of event {0}')
  public async removeSelection(eventId: number): Promise<void> {
    await this.expand();
    await this._selection(eventId).getByTestId('bet-slip-remove-selection').click();
  }

  /** Id of the bet from the success message, to find it later in the history. */
  public async getPlacedBetId(): Promise<number> {
    await this.successShouldBeShown();
    return Number(await this._success.getAttribute('data-bet-id'));
  }

  @assertion('Bet slip has {0} selections')
  public async selectionCountShouldBe(count: number): Promise<void> {
    // The badge in the slip header is visible even when the slip is collapsed.
    await expect(this._count, 'Bet slip counter').toHaveText(String(count));
    await this.expand();
    await expect(this._selections, 'Bet slip selections').toHaveCount(count);
  }

  @assertion('Bet slip is empty')
  public async shouldBeEmpty(): Promise<void> {
    await expect(this._count, 'Bet slip counter').toHaveText('0');
    await this.expand();
    await expect(this._empty, 'Empty bet slip hint should be visible').toBeVisible();
  }

  @assertion('Bet slip has selection of event {0}: {1}')
  public async selectionShouldBe(eventId: number, expected: SlipSelectionView): Promise<void> {
    await this.expand();
    const selection = this._selection(eventId);
    await expect(selection, `Event ${eventId} should be in the bet slip`).toBeVisible();
    await expect(
      selection.getByTestId('bet-slip-selection-event'),
      'Selection event name',
    ).toHaveText(expected.eventName);
    await expect(
      selection.getByTestId('bet-slip-selection-outcome'),
      'Selection outcome',
    ).toHaveText(expected.outcome);
    await expect(selection.getByTestId('bet-slip-selection-odds'), 'Selection odds').toHaveText(
      formatOdds(expected.odds),
    );
  }

  @assertion('Bet type is {0} with {1} selections')
  public async betTypeShouldBe(type: BetType, selections = 1): Promise<void> {
    await this.expand();
    await expect(this._betType, 'Bet type attribute').toHaveAttribute('data-bet-type', type);
    await expect(this._betType, 'Bet type label').toHaveText(
      type === BetType.Multi ? `Multi (${selections})` : 'Single',
    );
  }

  @assertion('Total odds are {0}')
  public async totalOddsShouldBe(odds: number): Promise<void> {
    await this.expand();
    await expect(this._totalOdds, 'Total odds').toHaveText(formatOdds(odds));
  }

  @assertion('Potential payout is {0}')
  public async potentialPayoutShouldBe(amount: number): Promise<void> {
    await this.expand();
    await expect(this._potentialPayout, 'Potential payout').toHaveText(formatMoney(amount));
  }

  @assertion('Bet is placed')
  public async successShouldBeShown(): Promise<void> {
    await this.expand();
    await expect(this._success, 'Bet placed message should be visible').toBeVisible();
    await expect(this._error, 'No bet slip error should be shown').toBeHidden();
  }

  @assertion('Bet slip error has code {0}')
  public async errorShouldHaveCode(code: ErrorCode): Promise<void> {
    await this.expand();
    await expect(this._error, 'Bet slip error should be visible').toBeVisible();
    await expect(this._error, 'Bet slip error code').toHaveAttribute('data-error-code', code);
    await expect(this._success, 'No success message should be shown').toBeHidden();
  }

  @assertion('Bet slip asks a guest to log in')
  public async loginPromptShouldBeShown(): Promise<void> {
    await this.expand();
    await expect(this._loginPrompt, 'Login prompt should be visible').toBeVisible();
    await expect(this._placeButton, 'Place bet button should not exist for a guest').toHaveCount(0);
  }

  private _selection(eventId: number): Locator {
    return this.root.locator(`[data-testid="bet-slip-selection"][data-event-id="${eventId}"]`);
  }
}
