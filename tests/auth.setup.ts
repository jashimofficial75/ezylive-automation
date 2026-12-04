import fs from 'node:fs';
import path from 'node:path';
import { test as setup, expect } from '../src/fixtures/test';
import { env, AUTH_FILE } from '../src/utils/env';

// Signs in once with EZY_EMAIL / EZY_PASSWORD and saves the session for the `app` project.
setup('sign in and save the session', async ({ page, loginPage, api }) => {
  await loginPage.goto();
  await loginPage.login(env.email, env.password);
  await expect(page, 'login did not leave /login — check EZY_EMAIL / EZY_PASSWORD').not.toHaveURL(
    /\/login/,
    {
      timeout: 30_000,
    },
  );
  expect(await api.me(), '/api/auth/me did not return the signed-in user').not.toBeNull();

  fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
  await page.context().storageState({ path: AUTH_FILE });
});
