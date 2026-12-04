import type { APIRequestContext, APIResponse } from '@playwright/test';

/**
 * GET that backs off on 429 (honouring Retry-After, capped) before giving up. The production
 * projects (`api`, `landing-live*`) share one IP-based rate limit, so a burst from several browser
 * projects must not turn into false failures.
 */
export async function getWithRetry(
  request: APIRequestContext,
  url: string,
  attempts = 4,
): Promise<APIResponse> {
  let res = await request.get(url);
  for (let i = 1; i < attempts && res.status() === 429; i++) {
    const retryAfter = Number(res.headers()['retry-after']);
    const waitMs = Math.min(
      Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 2000 * i,
      15_000,
    );
    await new Promise((resolve) => setTimeout(resolve, waitMs));
    res = await request.get(url);
  }
  return res;
}
