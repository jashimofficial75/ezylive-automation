import { defineConfig, devices } from '@playwright/test';
import { env, AUTH_FILE } from './src/utils/env';

const site = { baseURL: env.siteURL };
const app = { baseURL: env.appURL };

// Production rate-limits per IP (429): keep concurrency modest. The signed-in projects only exist when
// EZY_EMAIL / EZY_PASSWORD are set.
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : 3,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['json', { outputFile: 'reports/results.json' }],
    ['junit', { outputFile: 'reports/junit.xml' }],
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
  },
  projects: [
    // Marketing site: Chromium + cross-browser + mobile.
    { name: 'public', testDir: './tests/public', use: { ...devices['Desktop Chrome'], ...site } },
    {
      name: 'public-firefox',
      testDir: './tests/public',
      use: { ...devices['Desktop Firefox'], ...site },
    },
    {
      name: 'public-webkit',
      testDir: './tests/public',
      use: { ...devices['Desktop Safari'], ...site },
    },
    { name: 'public-mobile', testDir: './tests/public', use: { ...devices['Pixel 7'], ...site } },
    // APIRequestContext only; public read-only endpoints.
    { name: 'api', testDir: './tests/api', use: app },
    // Signed-out visitor flows on the app.
    { name: 'auth', testDir: './tests/auth', use: { ...devices['Desktop Chrome'], ...app } },
    ...(env.hasCredentials
      ? [
          {
            name: 'setup',
            testMatch: /auth\.setup\.ts/,
            retries: 0,
            use: { ...devices['Desktop Chrome'], ...app },
          },
          {
            name: 'app',
            testDir: './tests/app',
            dependencies: ['setup'],
            use: { ...devices['Desktop Chrome'], ...app, storageState: AUTH_FILE },
          },
        ]
      : []),
  ],
});
