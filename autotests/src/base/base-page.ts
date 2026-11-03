import { expect, type Locator, type Page } from '@playwright/test';
import { assertion, step } from '@utils/decorators';

/**
 * Base for every page object. A page knows its URL and its root element;
 * tests call `open()` instead of `page.goto()` and never touch locators directly.
 */
export abstract class BasePage {
  /** Path relative to baseURL, e.g. `/wallet`. */
  protected abstract readonly path: string;
  /** Element whose visibility means the page has rendered. */
  protected abstract readonly root: Locator;

  constructor(protected readonly page: Page) {}

  @step()
  public async open(): Promise<void> {
    await this.page.goto(this.path);
    await this.shouldBeOpened();
  }

  @assertion()
  public async shouldBeOpened(): Promise<void> {
    await expect(this.root, `${this.constructor.name} root should be visible`).toBeVisible();
  }

  public async isOpened(): Promise<boolean> {
    return this.root.isVisible();
  }

  protected byTestId(testId: string): Locator {
    return this.page.getByTestId(testId);
  }
}
