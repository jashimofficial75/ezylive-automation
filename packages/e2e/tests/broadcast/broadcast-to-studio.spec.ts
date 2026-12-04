import { test, expect } from '../../src/fixtures/test';

// Uses the session auth.setup.ts saved (storageState: AUTH_FILES.broadcast on the `broadcast` project).
test.describe('Create a broadcast and enter the studio', () => {
  test('[TC-BROADCAST-001] creating a Live Stream redirects to the studio pre-join @smoke', async ({
    page,
    dashboardPage,
    studioPage,
    api,
    createdRooms,
  }) => {
    await test.step('arrange: confirm the shared session is signed in', async () => {
      await dashboardPage.goto();
      const me = await api.me();
      expect(
        me,
        'the shared signed-in session saved by auth.setup.ts was not valid',
      ).not.toBeNull();
    });

    const title = `E2E broadcast ${Date.now()}`;

    await test.step('create a Live Stream broadcast', () => dashboardPage.createBroadcast(title));

    await test.step('land on the studio pre-join screen', async () => {
      await expect(page).toHaveURL(/\/studio\//);
      createdRooms.push(new URL(page.url()).pathname.split('/').filter(Boolean).pop()!);
      await expect(studioPage.roomTitle(title)).toBeVisible({ timeout: 15_000 });
      await expect(studioPage.joinStudioButton).toBeVisible();
    });
  });

  // "Join Studio" needs LiveKit plus a camera/microphone; headless Chrome and placeholder
  // LiveKit keys make that unverifiable locally (.claude/skills/verify/features/broadcast-to-studio.md).
  // This suite intentionally stops at the pre-join screen.
});
