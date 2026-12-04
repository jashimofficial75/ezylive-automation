import { test, expect } from '../../src/fixtures/test';

// Uses the session auth.setup.ts saved (storageState: AUTH_FILES.dashboard on the `dashboard` project).
test.describe('Destinations', () => {
  test('[TC-DEST-001] the Destinations page loads and shows a way to connect a platform @smoke', async ({
    destinationsPage,
  }) => {
    await test.step('load the page', async () => {
      await destinationsPage.goto();
      await expect(destinationsPage.heading).toBeVisible();
      await expect(destinationsPage.connectPlatformButton).toBeVisible();
    });
  });

  test('[TC-DEST-002] the connect modal lists Facebook, YouTube, Twitch and Custom RTMP', async ({
    destinationsPage,
  }) => {
    await destinationsPage.goto();
    await destinationsPage.openConnectModal();

    await expect(destinationsPage.platformChoice('Facebook')).toBeVisible();
    await expect(destinationsPage.platformChoice('YouTube')).toBeVisible();
    await expect(destinationsPage.platformChoice('Twitch')).toBeVisible();
    await expect(destinationsPage.platformChoice('Custom RTMP')).toBeVisible();
  });

  // Custom RTMP is deliberately NOT connected from this page — it's entered per live stream
  // (apps/dashboard/app/(dashboard)/destinations/page.tsx: "Custom RTMP isn't connected here —
  // it's entered per broadcast (URL + key)"). Choosing it shows instructions, not a connect form.
  test('[TC-DEST-003] choosing Custom RTMP shows instructions, not a connect form', async ({
    destinationsPage,
  }) => {
    await destinationsPage.goto();
    await destinationsPage.openConnectModal();
    await destinationsPage.platformChoice('Custom RTMP').click();

    await expect(destinationsPage.modalBackButton).toBeVisible();
  });
});
