import { test, expect } from '../../src/fixtures/test';

test.describe('404 page', () => {
  test('[TC-LANDING-019] an unknown path renders a friendly 404, not a bare error', async ({
    page,
  }) => {
    await page.goto('/this-definitely-does-not-exist-xyz');

    await expect(page).toHaveTitle(/page not found/i);
    await expect(page.locator('h1')).toHaveCount(1);
    // A link back into the site, so a lost visitor isn't stuck on a dead end.
    await expect(page.getByRole('link', { name: /home/i }).first()).toBeVisible();
  });
});
