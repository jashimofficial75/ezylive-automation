import { test, expect } from '../../src/fixtures/test';
import { readSignupCode } from '../../src/utils/devLog';

test.describe('Signup (free, no card)', () => {
  test('[TC-AUTH-001] a visitor can create a free account with an emailed code @smoke', async ({
    page,
    signupPage,
    api,
  }) => {
    const stamp = Date.now();
    const email = `e2e-signup-${stamp}@ezylive.test`;

    await test.step('submit the signup form', async () => {
      await signupPage.goto();
      await expect(page).toHaveURL(/\/signup/);

      await signupPage.fillDetails({
        firstName: 'E2E',
        lastName: 'Signup',
        email,
        password: `E2e-Test-${stamp}!`,
      });
      await signupPage.submitDetails();

      await expect(
        signupPage.codeInput,
        'the email-code step did not appear after submitting the signup form',
      ).toBeVisible({
        timeout: 15_000,
      });
    });

    await test.step('verify the emailed code and land signed in', async () => {
      const code = await readSignupCode(email);
      await signupPage.enterCode(code);
      await page.waitForURL((url) => !url.pathname.startsWith('/signup'), { timeout: 20_000 });
    });

    await test.step('confirm the session via /api/auth/me', async () => {
      const me = await api.me();
      expect(me?.user?.email, '/api/auth/me did not return the newly signed-up account').toBe(
        email,
      );
    });
  });

  test('[TC-AUTH-002] submitting the form without required fields keeps the visitor on /signup', async ({
    page,
    signupPage,
  }) => {
    await signupPage.goto();
    await signupPage.submitDetails();

    await expect(page).toHaveURL(/\/signup/);
    await expect(signupPage.codeInput).toBeHidden();
  });
});
