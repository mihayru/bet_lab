import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from '@base/base-page';
import type { Outcome } from '@shared/enums/outcome.enum';
import { assertion, step } from '@utils/decorators';
import { BetSlip } from '../components/bet-slip.component';
import { EventCard } from '../components/event-card.component';

export class EventsPage extends BasePage {
  protected readonly path = '/';
  protected readonly root: Locator;
  public readonly betSlip: BetSlip;
  private readonly _loading: Locator;
  private readonly _loadError: Locator;

  constructor(page: Page) {
    super(page);
    this.root = this.byTestId('events-list');
    this._loading = this.byTestId('events-loading');
    this._loadError = this.byTestId('events-error');
    this.betSlip = new BetSlip(page);
  }

  public eventCard(eventId: number): EventCard {
    return new EventCard(this.page, eventId);
  }

  /** Adds an outcome to the bet slip (or replaces the event's previous pick). */
  @step('Select {1} of event {0}')
  public async selectOutcome(eventId: number, outcome: Outcome): Promise<void> {
    // A docked slip on a narrow screen would cover the event cards.
    await this.betSlip.collapse();
    await this.eventCard(eventId).clickOdds(outcome);
    await this.eventCard(eventId).outcomeShouldBeSelected(outcome);
  }

  @assertion()
  public override async shouldBeOpened(): Promise<void> {
    await super.shouldBeOpened();
    await expect(this._loading, 'Events should finish loading').toBeHidden();
    await expect(this._loadError, 'Events should load without an error').toBeHidden();
  }
}
