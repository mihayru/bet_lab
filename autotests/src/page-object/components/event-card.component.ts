import { expect, type Locator, type Page } from '@playwright/test';
import { BaseComponent } from '@base/base-component';
import type { Outcome } from '@shared/enums/outcome.enum';
import { assertion, step } from '@utils/decorators';
import { formatOdds } from '../format';

/** An event on the events page, found by its `data-event-id`. */
export class EventCard extends BaseComponent {
  private readonly _name: Locator;

  constructor(
    page: Page,
    private readonly _eventId: number,
  ) {
    super(page, page.locator(`[data-testid="event-card"][data-event-id="${_eventId}"]`));
    this._name = this.byTestId('event-name');
  }

  @step('Click {0} odds')
  public async clickOdds(outcome: Outcome): Promise<void> {
    await this._oddsButton(outcome).click();
  }

  @assertion('Event name is {0}')
  public async nameShouldBe(name: string): Promise<void> {
    await expect(this._name, `Event ${this._eventId} name`).toHaveText(name);
  }

  @assertion('{0} odds are {1}')
  public async oddsShouldBe(outcome: Outcome, odds: number): Promise<void> {
    await expect(
      this._oddsButton(outcome).getByTestId('odds-value'),
      `Event ${this._eventId} ${outcome} odds`,
    ).toHaveText(formatOdds(odds));
  }

  @assertion('{0} odds are selected')
  public async outcomeShouldBeSelected(outcome: Outcome): Promise<void> {
    await expect(
      this._oddsButton(outcome),
      `Event ${this._eventId} ${outcome} odds should be pressed`,
    ).toHaveAttribute('aria-pressed', 'true');
  }

  @assertion('{0} odds are not selected')
  public async outcomeShouldNotBeSelected(outcome: Outcome): Promise<void> {
    await expect(
      this._oddsButton(outcome),
      `Event ${this._eventId} ${outcome} odds should not be pressed`,
    ).toHaveAttribute('aria-pressed', 'false');
  }

  private _oddsButton(outcome: Outcome): Locator {
    return this.byTestId(`odds-button-${outcome}`);
  }
}
