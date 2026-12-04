import { test, expect } from '../../src/fixtures/test';

test.describe('Admin isolation', () => {
  test('[TC-ADMIN-001] /admin/login loads independently of the regular dashboard session @smoke', async ({
    adminLoginPage,
  }) => {
    await adminLoginPage.goto();
    await expect(adminLoginPage.heading).toBeVisible();
    await expect(adminLoginPage.email).toBeVisible();
    await expect(adminLoginPage.password).toBeVisible();
  });

  // GatedShell (apps/dashboard/app/admin/AdminShell.tsx) treats a 401 from the separate admin
  // session check as "not an admin" and redirects to /admin/login?next=<path> — it never trusts
  // the regular ezl_sid/ezylive-auth dashboard session for admin access. This is a regression
  // guard for that authorization boundary (ties to the DASH-001 finding on display-cookie vs
  // real-session trust), not just a cosmetic routing check.
  // AdminShell.tsx: a 404 from the admin session check means "non-admin" and renders a "Not found"
  // page (hiding that /admin exists); only a 401 redirects to /admin/login.
  test('[TC-ADMIN-002] a regular (non-admin) dashboard session cannot reach /admin and sees "Not found"', async ({
    page,
    adminLoginPage,
  }) => {
    const session = page.waitForResponse((res) => res.url().includes('/api/admin/auth/session'));
    await page.goto('/admin');

    // The boundary itself: the admin session endpoint refuses a regular session with a 404 (not 401).
    expect((await session).status()).toBe(404);
    // ...and the UI reacts to it. Asserted after the page settled, so "no login form" is meaningful.
    await expect(page.getByText('Not found', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(adminLoginPage.email).toHaveCount(0);
  });
});
