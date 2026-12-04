import { test, expect } from '../../src/fixtures/test';
import { readSignupCode } from '../../src/utils/devLog';
import { LoginPage } from '../../src/pages';
import { ApiClient } from '../../src/api/ApiClient';

async function createAccount(
  page: import('@playwright/test').Page,
  signupPage: import('../../src/pages').SignupPage,
  tag: string,
) {
  const stamp = Date.now();
  const email = `e2e-${tag}-${stamp}@ezylive.test`;
  const password = `E2e-Test-${stamp}!`;

  await signupPage.goto();
  await signupPage.fillDetails({ firstName: 'E2E', lastName: tag, email, password });
  await signupPage.submitDetails();
  const code = await readSignupCode(email);
  await signupPage.enterCode(code);
  await page.waitForURL((url) => !url.pathname.startsWith('/signup'), { timeout: 20_000 });

  return { email, password };
}

test.describe('Login', () => {
  test('[TC-AUTH-010] an existing user can sign in with email and password @smoke', async ({
    page,
    browser,
    signupPage,
  }) => {
    const { email, password } = await test.step('arrange: create a fresh account', () =>
      createAccount(page, signupPage, 'login'));

    // A brand-new context = a genuinely signed-out visitor (no cookies, no client-side session).
    const visitor = await browser.newContext();
    try {
      const visitorPage = await visitor.newPage();

      await test.step('sign in with the fresh account', async () => {
        await visitorPage.goto('/login');
        await new LoginPage(visitorPage).login(email, password);
        await expect(visitorPage, 'login did not leave /login').not.toHaveURL(/\/login/, {
          timeout: 20_000,
        });
      });

      await test.step('confirm the session via /api/auth/me', async () => {
        const me = await new ApiClient(visitor.request).me();
        expect(me?.user?.email).toBe(email);
      });
    } finally {
      await visitor.close();
    }
  });

  test('[TC-AUTH-011] an incorrect password is rejected and the visitor stays signed out', async ({
    page,
    signupPage,
    loginPage,
    anonApi,
  }) => {
    const { email } = await test.step('arrange: create a fresh account', () =>
      createAccount(page, signupPage, 'badlogin'));

    await test.step('attempt sign in with the wrong password', async () => {
      await page.context().clearCookies();
      await page.goto('/login');
      await loginPage.login(email, 'definitely-the-wrong-password');
      await expect(page, 'an incorrect password did not keep the visitor on /login').toHaveURL(
        /\/login/,
      );
    });

    await test.step('confirm no session was created', async () => {
      const me = await anonApi.me();
      expect(me, '/api/auth/me returned a session after a rejected login').toBeNull();
    });
  });
});
