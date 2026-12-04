import { test, expect } from '../../src/fixtures/test';
import { PLAN_SLUGS } from '../../src/pages/LandingPages';

// astro dev re-renders every request from the API, so a matching number on page load does not
// alone prove the browser-side patch — assert against the browser's own /api/plans response.
test.describe('Landing live pricing', () => {
  test("[TC-LANDING-001] /pricing patches the Pro price from the browser's /api/plans call @smoke", async ({
    page,
    pricingPage,
  }) => {
    const plansResponse = page.waitForResponse(
      (res) => res.url().includes('/api/plans') && res.ok(),
    );
    await pricingPage.goto();
    const body = await (await plansResponse).json();

    const pro = body.plans?.find((p: { slug: string }) => p.slug === PLAN_SLUGS.pro);
    expect(pro, `no "${PLAN_SLUGS.pro}" plan in the /api/plans response`).toBeTruthy();

    const priceLocator = pricingPage.priceFor(PLAN_SLUGS.pro, 'monthly');
    await expect(
      priceLocator,
      'the Pro monthly price element did not reflect /api/plans',
    ).toContainText(String(Math.trunc(pro.priceMonthly)), { timeout: 10_000 });
  });

  test('[TC-LANDING-002] every advertised plan tier renders a live price element', async ({
    pricingPage,
  }) => {
    await pricingPage.goto();
    // The free tier is static copy on /pricing (no live price element); only paid tiers are patched.
    for (const slug of Object.values(PLAN_SLUGS).filter((s) => s !== PLAN_SLUGS.free)) {
      await expect(
        pricingPage.priceFor(slug, 'monthly'),
        `no live price element for plan "${slug}"`,
      ).toBeAttached();
    }
  });

  test('[TC-LANDING-003] the free tier is static $0 copy and agrees with /api/plans', async ({
    page,
    pricingPage,
  }) => {
    const plansResponse = page.waitForResponse(
      (res) => res.url().includes('/api/plans') && res.ok(),
    );
    await pricingPage.goto();
    const body = await (await plansResponse).json();
    const free = body.plans?.find((p: { slug: string }) => p.slug === PLAN_SLUGS.free);
    expect(free?.priceMonthly, 'the API no longer lists a $0 free plan').toBe(0);

    await expect(
      pricingPage.priceFor(PLAN_SLUGS.free, 'monthly'),
      'free tier unexpectedly became a live price',
    ).toHaveCount(0);
    await expect(page.getByText('$0').first(), 'free tier does not show $0').toBeVisible();
  });
});
