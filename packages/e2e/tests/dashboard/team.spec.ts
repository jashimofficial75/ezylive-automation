import { test, expect } from '../../src/fixtures/test';

test.describe('Team', () => {
  test('[TC-TEAM-001] the Team page loads @smoke', async ({ teamPage }) => {
    await teamPage.goto();
    await expect(teamPage.heading).toBeVisible();
  });

  // The shared setup account (tests/auth.setup.ts) signs up on the Free plan, which has
  // team.seats: 1 (confirmed via GET /api/plans) — the owner already fills that one seat, so
  // "Invite Member" is correctly disabled (apps/dashboard/.../team/page.tsx: `canInvite =
  // isAdmin && seatsKnown && (seatLimit === -1 || seatsUsed < seatLimit)`). Opening the invite
  // modal and validating its form needs a plan with more than one seat, which isn't reachable
  // locally (no real Stripe checkout — apps/dashboard/CLAUDE.md's known local limitation), so
  // this suite stops here rather than guessing at a flow it can't actually reach.
  test('[TC-TEAM-002] "Invite Member" is disabled when the studio is at its plan\'s seat limit', async ({
    page,
    teamPage,
  }) => {
    await teamPage.goto();
    // The page renders the button twice (header + empty state): the first must be disabled, and no
    // instance may be enabled (checked after the first is visible, so the page has rendered).
    const buttons = teamPage.inviteMemberButton;
    await expect(buttons.first()).toBeVisible();
    await expect(buttons.first()).toBeDisabled();
    await expect(buttons.and(page.locator(':enabled'))).toHaveCount(0);
  });
});
