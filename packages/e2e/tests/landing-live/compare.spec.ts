import { test, expect } from '../../src/fixtures/test';

test.describe('Compare pages', () => {
  test('[TC-LANDING-013] /compare index renders one H1 and header CTAs point at the app @smoke', async ({
    page,
    comparePage,
    siteHeader,
  }) => {
    await comparePage.goto();

    await expect(page.locator('h1'), '/compare should render exactly one H1').toHaveCount(1);
    await siteHeader.expectCtasLinkToApp();
  });

  test('[TC-LANDING-014] /compare/streamyard names the competitor in its H1 and shows the price disclaimer', async ({
    page,
    comparePage,
  }) => {
    await comparePage.goto(comparePage.detailPath('streamyard'));

    const h1 = page.locator('h1');
    await expect(h1, '/compare/streamyard should render exactly one H1').toHaveCount(1);
    await expect(h1).toContainText(/streamyard/i);

    // apps/landing/CLAUDE.md: competitor prices always carry PRICE_DISCLAIMER.
    await expect(page.getByText(/check their site/i).first()).toBeVisible();
  });
});
