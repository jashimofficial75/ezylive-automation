import { test, expect } from '../../src/fixtures/test';

test.describe('Blog', () => {
  test('[TC-LANDING-015] /blog index renders one H1 and header CTAs point at the app @smoke', async ({
    page,
    blogPage,
    siteHeader,
  }) => {
    await blogPage.goto();

    await expect(page.locator('h1'), '/blog should render exactly one H1').toHaveCount(1);
    await siteHeader.expectCtasLinkToApp();
  });

  test('[TC-LANDING-016] a blog post renders its own H1 and at least one internal product link', async ({
    page,
    blogPage,
  }) => {
    await blogPage.goto(blogPage.detailPath('best-riverside-alternatives'));

    const h1 = page.locator('h1');
    await expect(h1, 'the blog post should render exactly one H1').toHaveCount(1);
    await expect(h1).toContainText(/riverside/i);

    // apps/landing/CLAUDE.md: posts link to relevant /features, /use-cases, /compare pages.
    const internalLinks = page.locator(
      'main a[href^="/features"], main a[href^="/use-cases"], main a[href^="/compare"]',
    );
    await expect(
      internalLinks.first(),
      'blog post has no internal /features, /use-cases or /compare link',
    ).toBeVisible();
  });
});
