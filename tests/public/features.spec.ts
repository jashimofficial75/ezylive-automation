import { test, expect } from '../../src/fixtures/test';

test.describe('Features page', () => {
  test('[TC-LANDING-010] /features renders one H1 and its header CTAs point at the app @smoke', async ({
    page,
    featuresPage,
    siteHeader,
  }) => {
    await featuresPage.goto();

    const h1 = page.locator('h1');
    await expect(h1, '/features should render exactly one H1').toHaveCount(1);
    await expect(h1).toContainText(/feature/i);

    await siteHeader.expectCtasLinkToApp();
  });
});
