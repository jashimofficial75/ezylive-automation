import { test, expect } from '../../src/fixtures/test';

test.describe('Special lifetime deal page', () => {
  test('[TC-LANDING-017] /special-ltd-deal renders one H1 and a tier CTA pointing at the app @smoke', async ({
    page,
    specialDealPage,
  }) => {
    await specialDealPage.goto();

    await expect(page.locator('h1'), '/special-ltd-deal should render exactly one H1').toHaveCount(
      1,
    );

    // Tier CTAs go through the app host (apps/landing/CLAUDE.md: never hardcode app.ezylive.ai —
    // asserting the host, not a specific path, since the exact query string is deal-internal).
    const tierCta = page.locator('a[href*="app.ezylive.ai"]:visible').first();
    await expect(
      tierCta,
      'no tier CTA pointing at app.ezylive.ai was found on the deal page',
    ).toBeVisible();
  });
});
