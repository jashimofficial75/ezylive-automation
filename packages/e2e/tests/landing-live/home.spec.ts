import { test, expect } from '../../src/fixtures/test';

test.describe('Home page', () => {
  test('[TC-LANDING-009] / renders one H1 and header CTAs point at the app @smoke', async ({
    page,
    siteHeader,
  }) => {
    await page.goto('/');

    await expect(page.locator('h1'), '/ should render exactly one H1').toHaveCount(1);
    await siteHeader.expectCtasLinkToApp();
  });

  // The LAND-006 ghost-overlay bug (stale header-adjacent content after scrolling) is filed with
  // its own evidence in test-cases/bugs.ts — intentionally not asserted against here. Visual
  // regression coverage for it should be added once that's fixed; baselining the current state
  // would enshrine the bug as "passing".
});
