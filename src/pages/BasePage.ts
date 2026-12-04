import { expect, type Page } from '@playwright/test';

export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  abstract readonly path: string;

  async goto(path: string = this.path) {
    await this.page.goto(path);
  }

  async expectTitle(pattern: string | RegExp) {
    await expect(this.page).toHaveTitle(pattern);
  }

  async expectURL(pattern: string | RegExp, timeout?: number) {
    await expect(this.page).toHaveURL(pattern, timeout ? { timeout } : undefined);
  }
}
