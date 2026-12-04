import { test, expect } from '../../src/fixtures/test';
import { env } from '../../src/utils/env';

test.describe('Team', () => {
  test('[TC-TEAM-001] the Team page loads @smoke', async ({ teamPage }) => {
    await teamPage.goto();
    await expect(teamPage.heading).toBeVisible();
  });

  // A Free plan has a single seat that the owner already fills, so "Invite Member" is disabled.
  // Plan-specific: runs only when EZY_PLAN=free.
  test('[TC-TEAM-002] "Invite Member" is disabled when the studio is at its plan\'s seat limit', async ({
    page,
    teamPage,
  }) => {
    test.skip(!env.isFreePlan, 'EZY_PLAN is not "free"');
    await teamPage.goto();
    // The page renders the button twice (header + empty state): the first must be disabled, and no
    // instance may be enabled (checked after the first is visible, so the page has rendered).
    const buttons = teamPage.inviteMemberButton;
    await expect(buttons.first()).toBeVisible();
    await expect(buttons.first()).toBeDisabled();
    await expect(buttons.and(page.locator(':enabled'))).toHaveCount(0);
  });
});
