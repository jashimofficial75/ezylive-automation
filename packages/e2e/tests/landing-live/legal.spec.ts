import { test, expect } from '../../src/fixtures/test';

// Plain content pages with no dedicated page object — raw `page.goto()` is clearer than a
// one-field class for three near-identical routes (see CLAUDE.md: avoid premature abstraction).
const LEGAL_PAGES: { path: string; heading: RegExp }[] = [
  { path: '/privacy', heading: /privacy policy/i },
  { path: '/terms', heading: /terms of service/i },
  { path: '/refund', heading: /refund policy/i },
];

test.describe('Legal pages', () => {
  for (const { path, heading } of LEGAL_PAGES) {
    test(`[TC-LANDING-018] ${path} renders one H1 matching its policy name`, async ({
      page,
      siteHeader,
    }) => {
      await page.goto(path);

      const h1 = page.locator('h1');
      await expect(h1, `${path} should render exactly one H1`).toHaveCount(1);
      await expect(h1).toContainText(heading);

      await siteHeader.expectCtasLinkToApp();
    });
  }
});
