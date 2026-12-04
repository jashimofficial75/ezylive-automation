import { test, expect } from '../../src/fixtures/test';

// View lives in the URL (?view=files|trash, default = sessions) — see
// apps/dashboard/app/(dashboard)/recordings/page.tsx.
test.describe('Recordings', () => {
  for (const view of ['sessions', 'files', 'trash'] as const) {
    const tag = view === 'sessions' ? ' @smoke' : '';

    test(`[TC-REC-00${['sessions', 'files', 'trash'].indexOf(view) + 1}] the ${view} view loads and selects its own tab${tag}`, async ({
      recordingsPage,
    }) => {
      await recordingsPage.goto(recordingsPage.urlFor(view));
      await expect(recordingsPage.heading).toBeVisible();
      // The URL's ?view= must drive the switch — a different view silently loading would still pass
      // a heading-only check.
      await expect(recordingsPage.viewSwitch(view)).toBeChecked();
      for (const other of (['sessions', 'files', 'trash'] as const).filter((v) => v !== view)) {
        await expect(recordingsPage.viewSwitch(other)).not.toBeChecked();
      }
    });
  }
});
