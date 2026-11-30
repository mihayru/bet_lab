import { expect, type Locator, type Page } from '@playwright/test';
import type { BetStatus } from '@shared/enums/bet-status.enum';
import { assertion, step } from '@utils/decorators';
import { BetRow } from '../components/bet-row.component';
import { AccountPage } from './account.page';

export class HistoryPage extends AccountPage {
  protected readonly path = '/history';
  protected readonly root: Locator;
  private readonly _statusFilter: Locator;
  private readonly _rows: Locator;
  private readonly _empty: Locator;
  private readonly _pageIndicator: Locator;
  private readonly _total: Locator;
  private readonly _prevButton: Locator;
  private readonly _nextButton: Locator;

  constructor(page: Page) {
    super(page);
    this.root = this.byTestId('history-page');
    this._statusFilter = this.byTestId('history-status-filter');
    this._rows = this.byTestId('bet-row');
    this._empty = this.byTestId('history-empty');
    this._pageIndicator = this.byTestId('history-page-indicator');
    this._total = this.byTestId('history-total');
    this._prevButton = this.byTestId('history-prev-page');
    this._nextButton = this.byTestId('history-next-page');
  }

  public betRow(betId: number): BetRow {
    return new BetRow(this.page, betId);
  }

  /** `null` shows bets of every status. */
  @step('Filter bets by status {0}')
  public async filterByStatus(status: BetStatus | null): Promise<void> {
    await this._statusFilter.selectOption(status ?? '');
  }

  @step('Go to the next page')
  public async openNextPage(): Promise<void> {
    await this._nextButton.click();
  }

  @step('Go to the previous page')
  public async openPreviousPage(): Promise<void> {
    await this._prevButton.click();
  }

  /** Exactly these bets are listed on the current page, in any order. */
  @assertion('Listed bets are {0}')
  public async betsShouldBe(betIds: number[]): Promise<void> {
    await expect(this._rows, 'Number of listed bets').toHaveCount(betIds.length);
    for (const betId of betIds) {
      await this.betRow(betId).shouldBeVisible();
    }
  }

  @assertion('{0} bets are listed')
  public async rowCountShouldBe(count: number): Promise<void> {
    await expect(this._rows, 'Number of listed bets').toHaveCount(count);
  }

  @assertion('History is empty')
  public async shouldBeEmpty(): Promise<void> {
    await expect(this._empty, 'Empty history hint should be visible').toBeVisible();
    await expect(this._rows, 'No bets should be listed').toHaveCount(0);
  }

  @assertion('Page {0} of {1}, {2} bets in total')
  public async paginationShouldBe(page: number, totalPages: number, total: number): Promise<void> {
    await expect(this._pageIndicator, 'Page indicator').toHaveText(`Page ${page} of ${totalPages}`);
    await expect(this._total, 'Total number of bets').toHaveText(`${total} bets`);
    await expect(this._prevButton, 'Previous page button state').toBeEnabled({
      enabled: page > 1,
    });
    await expect(this._nextButton, 'Next page button state').toBeEnabled({
      enabled: page < totalPages,
    });
  }
}
