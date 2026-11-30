import { expect, type Locator, type Page } from '@playwright/test';
import { Header } from '@page-object/components/header.component';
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

  /** The header is part of the app layout, so every page has it. */
  public readonly header: Header;

  constructor(protected readonly page: Page) {
    this.header = new Header(page);
  }

  @step()
  public async open(): Promise<void> {
    await this.navigate();
    await this.shouldBeOpened();
  }

  /** Goes to the page without expecting its content, e.g. when a guest gets a login prompt instead. */
  @step()
  public async navigate(): Promise<void> {
    await this.page.goto(this.path);
    // The header shows the account area only after the client session has loaded,
    // so after this the page is hydrated and safe to interact with.
    await this.header.shouldBeLoaded();
  }

  @assertion()
  public async shouldBeOpened(): Promise<void> {
    await expect(this.page, `URL path should be ${this.path}`).toHaveURL(
      (url) => url.pathname === this.path,
    );
    await expect(this.root, `${this.constructor.name} root should be visible`).toBeVisible();
    await this.header.shouldBeLoaded();
  }

  public async isOpened(): Promise<boolean> {
    return this.root.isVisible();
  }

  protected byTestId(testId: string): Locator {
    return this.page.getByTestId(testId);
  }
}
