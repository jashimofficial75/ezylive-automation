import { expect, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

// The header is shared across every landing page — one object, reused by every spec, instead of
// re-deriving "is the CTA pointing at the app" per page.
export class SiteHeader {
  constructor(
    private readonly page: Page,
    private readonly isMobile = false,
  ) {}

  // Getters, not eagerly-initialized fields: a field initializer here would run before this
  // class's own constructor body assigns `this.page` (own-class field init order), throwing
  // "used before its initialization" — getters are evaluated lazily, after construction.
  get startFree() {
    return this.page.getByRole('banner').getByRole('link', { name: 'Start free' });
  }
  get signIn() {
    return this.page.getByRole('banner').getByRole('link', { name: 'Sign in' });
  }
  get menuButton() {
    return this.page.getByRole('banner').getByRole('button', { name: 'Menu' });
  }

  async expectCtasLinkToApp() {
    // On mobile projects the header's "Sign in" lives behind the hamburger; use the mobile nav's copy.
    if (this.isMobile) await this.menuButton.click();
    const signIn = this.isMobile
      ? this.page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'Sign in' })
      : this.signIn;
    await expect(
      this.startFree,
      'header "Start free" CTA is not pointing at the app (should use signupUrl())',
    ).toHaveAttribute('href', /^https:\/\/app\.ezylive\.ai\/signup/);
    await expect(
      signIn,
      'header "Sign in" link is not pointing at the app (should use LOGIN_URL)',
    ).toHaveAttribute('href', /^https:\/\/app\.ezylive\.ai\/login/);
  }
}

export class FeaturesPage extends BasePage {
  readonly path = '/features';
}

export class UseCasesPage extends BasePage {
  readonly path = '/use-cases';
  detailPath(slug: string) {
    return `/use-cases/${slug}`;
  }
}

export class ComparePage extends BasePage {
  readonly path = '/compare';
  detailPath(slug: string) {
    return `/compare/${slug}`;
  }
}

export class BlogPage extends BasePage {
  readonly path = '/blog';
  detailPath(slug: string) {
    return `/blog/${slug}`;
  }
}

export class SpecialDealPage extends BasePage {
  readonly path = '/special-ltd-deal';
}

// Fact keys use plan slugs, not display names — see apps/landing/src/lib/live-facts.ts.
export const PLAN_SLUGS = {
  free: 'free',
  creator: 'standard',
  pro: 'advanced',
  business: 'business',
} as const;

export type BillingInterval = 'monthly' | 'yearly' | 'lifetime';

export class PricingPage extends BasePage {
  readonly path = '/pricing';

  /** A `[data-live="price:<slug>:<interval>"]` element, patched client-side from /api/plans. */
  priceFor(slug: (typeof PLAN_SLUGS)[keyof typeof PLAN_SLUGS], interval: BillingInterval) {
    return this.page.locator(`[data-live="price:${slug}:${interval}"]`);
  }

  liveFact(key: string) {
    return this.page.locator(`[data-live="${key}"]`);
  }

  async waitForPlansFetch() {
    await this.page.waitForResponse((res) => res.url().includes('/api/plans') && res.ok());
  }
}
