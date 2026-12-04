import fs from 'node:fs';
import path from 'node:path';
import { test as setup } from '../src/fixtures/test';
import { readSignupCode } from '../src/utils/devLog';
import { AUTH_FILES, accountFile } from '../src/utils/env';

// Runs once before the projects that need a signed-in dashboard session. Each of them gets its OWN
// fresh free account (local signup never needs a real inbox — the code is logged, see
// src/utils/devLog.ts), so `broadcast` (creates rooms) and `dashboard` (reads pages) can run in
// parallel without sharing a studio. Accounts can't be deleted through the API, so they are left
// behind in the local DB — `.claude/skills/verify/scripts/up.sh --fresh` wipes it.
for (const name of Object.keys(AUTH_FILES) as (keyof typeof AUTH_FILES)[]) {
  // eslint-disable-next-line playwright/expect-expect -- arrange-only: saves state, asserts nothing
  setup(
    `create the ${name} account and save its signed-in session`,
    async ({ page, signupPage }) => {
      const stamp = `${Date.now()}-${name}`;
      const account = {
        firstName: 'E2E',
        lastName: `Setup ${name}`,
        email: `e2e-${name}-${stamp}@ezylive.test`,
        password: `E2e-Test-${stamp}!`,
      };

      await signupPage.goto();
      await signupPage.fillDetails(account);
      await signupPage.submitDetails();

      const code = await readSignupCode(account.email);
      await signupPage.enterCode(code);
      await page.waitForURL((url) => !url.pathname.startsWith('/signup'), { timeout: 20_000 });

      fs.mkdirSync(path.dirname(AUTH_FILES[name]), { recursive: true });
      fs.writeFileSync(accountFile(name), JSON.stringify(account, null, 2));
      await page.context().storageState({ path: AUTH_FILES[name] });
    },
  );
}
