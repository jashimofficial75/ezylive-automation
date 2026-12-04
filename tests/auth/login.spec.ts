import { test, expect } from '../../src/fixtures/test';
import { env } from '../../src/utils/env';
import { LoginPage } from '../../src/pages';
import { ApiClient } from '../../src/api/ApiClient';

test.describe('Login', () => {
  test('[TC-AUTH-001] the login page offers email, password and a way to recover or sign up @smoke', async ({
    loginPage,
  }) => {
    await loginPage.goto();
    await expect(loginPage.email).toBeVisible();
    await expect(loginPage.password).toBeVisible();
    await expect(loginPage.signInButton).toBeVisible();
    await expect(loginPage.forgotPasswordLink).toBeVisible();
    await expect(loginPage.signUpLink).toBeVisible();
  });

  test('[TC-AUTH-010] a registered user can sign in with email and password @smoke', async ({
    browser,
  }) => {
    test.skip(!env.hasCredentials, 'set EZY_EMAIL / EZY_PASSWORD in .env');
    // A brand-new context = a genuinely signed-out visitor (no cookies, no client-side session).
    const visitor = await browser.newContext({ baseURL: env.appURL });
    try {
      const page = await visitor.newPage();
      await page.goto('/login');
      await new LoginPage(page).login(env.email, env.password);
      await expect(page, 'login did not leave /login').not.toHaveURL(/\/login/, {
        timeout: 30_000,
      });
      const me = await new ApiClient(visitor.request).me();
      expect(me?.user?.email?.toLowerCase()).toBe(env.email.toLowerCase());
    } finally {
      await visitor.close();
    }
  });

  test('[TC-AUTH-011] unknown credentials are rejected and no session is created', async ({
    page,
    loginPage,
    anonApi,
  }) => {
    await loginPage.goto();
    await loginPage.login(
      `nobody-${Date.now()}@example.invalid`,
      'definitely-the-wrong-password-1',
    );
    await expect(page, 'wrong credentials did not keep the visitor on /login').toHaveURL(/\/login/);
    expect(await anonApi.me(), '/api/auth/me returned a session after a rejected login').toBeNull();
  });
});
