import { test, expect } from '../../src/fixtures/test';

test.describe('Use cases', () => {
  test('[TC-LANDING-011] /use-cases index renders one H1 and header CTAs point at the app @smoke', async ({
    page,
    useCasesPage,
    siteHeader,
  }) => {
    await useCasesPage.goto();

    await expect(page.locator('h1'), '/use-cases should render exactly one H1').toHaveCount(1);
    await siteHeader.expectCtasLinkToApp();
  });

  test('[TC-LANDING-012] /use-cases/podcasts renders its own H1, distinct from the index page', async ({
    page,
    useCasesPage,
  }) => {
    await useCasesPage.goto(useCasesPage.detailPath('podcasts'));

    const h1 = page.locator('h1');
    await expect(h1, '/use-cases/podcasts should render exactly one H1').toHaveCount(1);
    await expect(h1).toContainText(/podcast/i);
  });
});
