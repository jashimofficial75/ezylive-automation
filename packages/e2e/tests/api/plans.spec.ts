import { test, expect } from '../../src/fixtures/test';
import { getWithRetry } from '../../src/api/retry';
import { PLAN_SLUGS } from '../../src/pages/LandingPages';

// Runs against the live production API (env.apiURL, no Docker/local stack needed) and never
// mutates anything — GET-only, public, read-only endpoints.
test.describe('Plans API (public, read-only)', () => {
  test('[TC-API-001] GET /api/plans returns the current public plan catalog @smoke', async ({
    request,
  }) => {
    await test.step('request the catalog', async () => {
      const res = await getWithRetry(request, '/api/plans');
      expect(res.ok(), `GET /api/plans -> ${res.status()}`).toBeTruthy();
      expect(res.headers()['content-type']).toContain('application/json');

      const body = await res.json();
      expect(body.version, 'expected a v2 plans response').toBeGreaterThanOrEqual(2);
      expect(Array.isArray(body.plans)).toBe(true);

      const slugs = body.plans.map((plan: { slug: string }) => plan.slug);
      for (const slug of Object.values(PLAN_SLUGS)) {
        expect(slugs, `missing plan slug "${slug}"`).toContain(slug);
      }
    });
  });

  test('[TC-API-002] every standard plan has a non-negative monthly price; custom-pricing plans are explicitly null', async ({
    request,
  }) => {
    const res = await getWithRetry(request, '/api/plans');
    const body = await res.json();
    const plans = body.plans as {
      slug: string;
      priceMonthly: unknown;
      isCustomPricing?: boolean;
    }[];

    // Custom-pricing plans (e.g. Enterprise) deliberately report priceMonthly: null — `typeof null`
    // is "object" in JS, so this must be checked explicitly rather than assuming every plan prices
    // the same way. Partition first so neither loop below has a conditional expect.
    const customPricingPlans = plans.filter((plan) => plan.isCustomPricing);
    const standardPlans = plans.filter((plan) => !plan.isCustomPricing);

    for (const plan of customPricingPlans) {
      expect(
        plan.priceMonthly,
        `custom-pricing plan "${plan.slug}" should report priceMonthly: null, not a number`,
      ).toBeNull();
    }
    for (const plan of standardPlans) {
      expect(typeof plan.priceMonthly, `plan "${plan.slug}" priceMonthly is not a number`).toBe(
        'number',
      );
      expect(
        plan.priceMonthly as number,
        `plan "${plan.slug}" has a negative priceMonthly`,
      ).toBeGreaterThanOrEqual(0);
    }
  });
});
