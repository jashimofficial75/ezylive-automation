import { test, expect } from '../../src/fixtures/test';
import { env } from '../../src/utils/env';

test.describe('Special lifetime deal page', () => {
  test('[TC-LANDING-017] /special-ltd-deal renders one H1 and a tier CTA pointing at the app @smoke', async ({
    page,
    specialDealPage,
  }) => {
    await specialDealPage.goto();

    await expect(page.locator('h1'), '/special-ltd-deal should render exactly one H1').toHaveCount(
      1,
    );
    // Tier CTAs must go through the app host (asserting the host, not a path: the query string is deal-internal).
    const tierCta = page.locator(`a[href^="${env.appURL}"]:visible`).first();
    await expect(
      tierCta,
      'no tier CTA pointing at the app was found on the deal page',
    ).toBeVisible();
  });
});
