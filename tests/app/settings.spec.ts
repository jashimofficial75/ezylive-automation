import { test, expect } from '../../src/fixtures/test';
import { env } from '../../src/utils/env';

// "Manage Payment Method" only renders for a paid subscription, and reaching a paid plan needs real
// checkout, so only the page load (any plan) and the Free-plan upgrade prompt are covered.
test.describe('Settings', () => {
  test('[TC-SETTINGS-001] the Settings page loads @smoke', async ({ settingsPage }) => {
    await settingsPage.goto();
    await expect(settingsPage.heading).toBeVisible();
  });

  test('[TC-SETTINGS-002] a Free-plan account sees the upgrade prompt', async ({
    settingsPage,
  }) => {
    test.skip(!env.isFreePlan, 'EZY_PLAN is not "free"');
    await settingsPage.goto();
    await expect(settingsPage.upgradeToUnlockText).toBeVisible();
  });
});
