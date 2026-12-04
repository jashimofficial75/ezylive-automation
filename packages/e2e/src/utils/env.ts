import 'dotenv/config';
import path from 'node:path';

// packages/e2e/src/utils -> repo root is four levels up. Playwright compiles config/tests to
// CJS, where `__dirname` is a real global — avoid import.meta (ESM-only) so this loads there too.
export const ROOT = path.resolve(__dirname, '../../../..');

export const env = {
  // The single-origin proxy (dashboard + /studio/* + /api/*), started by
  // .claude/skills/verify/scripts/up.sh. Never drive the apps' own dev ports directly:
  // the dashboard emits same-origin links to /studio/<id> that only the proxy routes.
  proxyURL: process.env.PROXY_URL ?? 'http://localhost:4080',
  // Landing is its own origin, not behind the proxy.
  landingURL: process.env.LANDING_URL ?? 'http://localhost:4003',
  // The production API domain the live landing site itself calls client-side (confirmed via a
  // captured dev-log network trace). Defaults here rather than to the local proxy so the `api`
  // project's read-only public-endpoint checks can run without a local stack / Docker.
  apiURL: process.env.API_URL ?? 'https://app.ezylive.ai',
  // True when the dashboard/studio under test is the local stack (placeholder Stripe keys etc.).
  get isLocalStack() {
    return /^https?:\/\/(localhost|127\.0\.0\.1)/.test(this.proxyURL);
  },
  discordWebhookUrl: process.env.DISCORD_WEBHOOK_URL ?? '',
  get hasDiscordWebhook() {
    return Boolean(this.discordWebhookUrl);
  },
};

// One signed-in account per project that mutates account state, so projects can run in parallel
// without racing on the same studio (see tests/auth.setup.ts).
export const AUTH_FILES = {
  broadcast: '.auth/broadcast.json',
  dashboard: '.auth/dashboard.json',
} as const;
export const accountFile = (name: keyof typeof AUTH_FILES) => `.auth/${name}-account.json`;

// Where up.sh writes the running stack's dev server log — the signup verification code
// (MAIL_ENABLED=false locally) is logged there instead of being emailed.
export const DEV_LOG = path.join(ROOT, '.verify/run/dev.log');
