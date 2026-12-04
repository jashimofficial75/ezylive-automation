import 'dotenv/config';

const flag = (v: string | undefined) => v?.toLowerCase() === 'true';

export const env = {
  /** Marketing site. */
  siteURL: process.env.SITE_URL ?? 'https://ezylive.ai',
  /** Dashboard + /studio/* + /api/* (one origin). */
  appURL: process.env.APP_URL ?? 'https://app.ezylive.ai',
  email: process.env.EZY_EMAIL ?? '',
  password: process.env.EZY_PASSWORD ?? '',
  plan: (process.env.EZY_PLAN ?? 'free').toLowerCase(),
  allowMutations: flag(process.env.ALLOW_MUTATIONS),
  discordWebhookUrl: process.env.DISCORD_WEBHOOK_URL ?? '',
  get hasCredentials() {
    return Boolean(this.email && this.password);
  },
  get isFreePlan() {
    return this.plan === 'free';
  },
  /** True when the app under test is a local dev stack (placeholder Stripe keys etc.). */
  get isLocalApp() {
    return /^https?:\/\/(localhost|127\.0\.0\.1)/.test(this.appURL);
  },
  get hasDiscordWebhook() {
    return Boolean(this.discordWebhookUrl);
  },
  /** Regex-safe origin of the app, for asserting that site CTAs point at it. */
  get appOriginPattern() {
    return this.appURL.replace(/\/$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  },
};

export const AUTH_FILE = '.auth/user.json';
