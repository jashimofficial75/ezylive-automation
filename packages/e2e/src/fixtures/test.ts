import { test as base, expect } from '@playwright/test';
import { ApiClient } from '../api/ApiClient';
import { env } from '../utils/env';
import {
  LoginPage,
  SignupPage,
  DashboardPage,
  StudioPage,
  PricingPage,
  SiteHeader,
  FeaturesPage,
  UseCasesPage,
  ComparePage,
  BlogPage,
  SpecialDealPage,
  DestinationsPage,
  TeamPage,
  SettingsPage,
  AdminLoginPage,
  RecordingsPage,
} from '../pages';

type Fixtures = {
  loginPage: LoginPage;
  signupPage: SignupPage;
  dashboardPage: DashboardPage;
  studioPage: StudioPage;
  pricingPage: PricingPage;
  siteHeader: SiteHeader;
  featuresPage: FeaturesPage;
  useCasesPage: UseCasesPage;
  comparePage: ComparePage;
  blogPage: BlogPage;
  specialDealPage: SpecialDealPage;
  destinationsPage: DestinationsPage;
  teamPage: TeamPage;
  settingsPage: SettingsPage;
  adminLoginPage: AdminLoginPage;
  recordingsPage: RecordingsPage;
  api: ApiClient;
  anonApi: ApiClient;
  pageErrors: Error[];
  /** Push the id of every room a test creates; they are deleted via the API after the test. */
  createdRooms: string[];
};

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  signupPage: async ({ page }, use) => {
    await use(new SignupPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  studioPage: async ({ page }, use) => {
    await use(new StudioPage(page));
  },
  pricingPage: async ({ page }, use) => {
    await use(new PricingPage(page));
  },
  siteHeader: async ({ page, isMobile }, use) => {
    await use(new SiteHeader(page, isMobile));
  },
  featuresPage: async ({ page }, use) => {
    await use(new FeaturesPage(page));
  },
  useCasesPage: async ({ page }, use) => {
    await use(new UseCasesPage(page));
  },
  comparePage: async ({ page }, use) => {
    await use(new ComparePage(page));
  },
  blogPage: async ({ page }, use) => {
    await use(new BlogPage(page));
  },
  specialDealPage: async ({ page }, use) => {
    await use(new SpecialDealPage(page));
  },
  destinationsPage: async ({ page }, use) => {
    await use(new DestinationsPage(page));
  },
  teamPage: async ({ page }, use) => {
    await use(new TeamPage(page));
  },
  settingsPage: async ({ page }, use) => {
    await use(new SettingsPage(page));
  },
  adminLoginPage: async ({ page }, use) => {
    await use(new AdminLoginPage(page));
  },
  recordingsPage: async ({ page }, use) => {
    await use(new RecordingsPage(page));
  },

  // Shares the browser context's cookies — authenticated once a UI login/signup has run.
  api: async ({ context }, use) => {
    await use(new ApiClient(context.request));
  },
  createdRooms: async ({ api }, use) => {
    const ids: string[] = [];
    await use(ids);
    for (const id of ids) {
      const status = await api.deleteRoom(id);
      // 404 = already gone; anything else means we leaked test data — surface it.
      if (status !== 200 && status !== 404)
        console.warn(`e2e cleanup: DELETE room ${id} -> ${status}`);
    }
  },
  // A fresh, cookie-less request context — for asserting endpoints reject anonymous callers.
  anonApi: async ({ playwright, baseURL }, use) => {
    const ctx = await playwright.request.newContext({ baseURL });
    await use(new ApiClient(ctx));
    await ctx.dispose();
  },

  // auto: true — every test gets uncaught-JS-exception collection for free.
  pageErrors: [
    async ({ page }, use) => {
      const errors: Error[] = [];
      page.on('pageerror', (err) => errors.push(err));
      await use(errors);
      // Every test fails on an uncaught JS exception — no per-spec assertion needed. Only errors the
      // local stack is known to raise (placeholder Stripe key: Stripe.js refuses to init) are ignored.
      const unexpected = errors.filter(
        (e) => !(env.isLocalStack && /publishable key/i.test(e.message)),
      );
      expect(
        unexpected,
        `uncaught JS errors: ${unexpected.map((e) => e.message).join('; ')}`,
      ).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
