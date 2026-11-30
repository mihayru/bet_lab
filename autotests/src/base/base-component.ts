import type { Locator, Page } from '@playwright/test';

/**
 * Base for a part of a page (header, bet slip, a list item).
 * Every locator of a component is searched inside its root, so two cards never mix up.
 */
export abstract class BaseComponent {
  constructor(
    protected readonly page: Page,
    protected readonly root: Locator,
  ) {}

  protected byTestId(testId: string): Locator {
    return this.root.getByTestId(testId);
  }
}
