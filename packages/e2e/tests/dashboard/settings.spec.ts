import { test, expect } from '../../src/fixtures/test';

// "Manage Payment Method" only renders for a paid subscription (`{!isFree && ...}` in
// apps/dashboard/app/(dashboard)/settings/page.tsx) — the shared Free-plan setup account never
// sees it, and reaching a paid plan needs real Stripe checkout, unavailable locally with
// placeholder keys (apps/dashboard/CLAUDE.md). That flow is intentionally not covered here; this
// suite only asserts what the Free-plan account can actually reach.
test.describe('Settings (Free plan)', () => {
  test('[TC-SETTINGS-001] the Settings page loads and shows an upgrade prompt for a Free-plan account @smoke', async ({
    settingsPage,
  }) => {
    await settingsPage.goto();
    await expect(settingsPage.heading).toBeVisible();
    await expect(settingsPage.upgradeToUnlockText).toBeVisible();
  });
});
