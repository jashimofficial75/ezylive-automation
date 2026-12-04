import { defineConfig, devices } from '@playwright/test';
import { env, AUTH_FILES } from './src/utils/env';

// Drive the dashboard/studio/api through the single-origin proxy (:4080, started by
// .claude/skills/verify/scripts/up.sh), never the apps' own dev ports: the dashboard emits
// same-origin links to /studio/<id> that only the proxy (like prod's load balancer) routes.
// Landing is its own origin (:4003), not behind the proxy.
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['json', { outputFile: 'reports/results.json' }],
    ['junit', { outputFile: 'reports/junit.xml' }],
  ],
  use: {
    baseURL: env.proxyURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/, retries: 0 },
    {
      name: 'auth',
      testDir: './tests/auth',
      fullyParallel: false,
      workers: 1,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'broadcast',
      testDir: './tests/broadcast',
      dependencies: ['setup'],
      fullyParallel: false,
      workers: 1,
      use: { ...devices['Desktop Chrome'], storageState: AUTH_FILES.broadcast },
    },
    {
      // Destinations/Team/Settings/Recordings/admin-isolation — everything that needs the
      // shared signed-in dashboard session but isn't the broadcast->studio flow itself.
      name: 'dashboard',
      testDir: './tests/dashboard',
      dependencies: ['setup'],
      fullyParallel: false,
      workers: 1,
      use: { ...devices['Desktop Chrome'], storageState: AUTH_FILES.dashboard },
    },
    {
      name: 'landing',
      testDir: './tests/landing',
      use: { ...devices['Desktop Chrome'], baseURL: env.landingURL },
    },
    {
      // Drives the real production site, not the local build — Docker/the local stack isn't a
      // prerequisite for these, unlike every other project here. Kept separate from `landing` so
      // pointing LANDING_URL at a local build (the `landing` project) is never silently overridden.
      name: 'landing-live',
      testDir: './tests/landing-live',
      use: { ...devices['Desktop Chrome'], baseURL: 'https://ezylive.ai' },
    },
    // Cross-browser matrix for the public, unauthenticated landing suite only — never for
    // auth/broadcast, which are session-dependent and far more prone to cross-browser flake for
    // comparatively little payoff locally.
    {
      name: 'landing-live-firefox',
      testDir: './tests/landing-live',
      use: { ...devices['Desktop Firefox'], baseURL: 'https://ezylive.ai' },
    },
    {
      name: 'landing-live-webkit',
      testDir: './tests/landing-live',
      use: { ...devices['Desktop Safari'], baseURL: 'https://ezylive.ai' },
    },
    {
      name: 'landing-live-mobile',
      testDir: './tests/landing-live',
      use: { ...devices['Pixel 7'], baseURL: 'https://ezylive.ai' },
    },
    {
      // APIRequestContext-only specs, no browser. Hits production's public, read-only
      // endpoints (env.apiURL) — Docker/the local stack isn't a prerequisite, same reasoning
      // as `landing-live`. Never asserts on or mutates anything requiring authentication.
      name: 'api',
      testDir: './tests/api',
      use: { baseURL: env.apiURL },
    },
  ],
});
