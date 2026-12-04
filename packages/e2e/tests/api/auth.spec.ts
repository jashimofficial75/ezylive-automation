import { test, expect } from '../../src/fixtures/test';

// Anonymous, read-only — asserts the API rejects an unauthenticated caller, never attempts to
// authenticate (that's covered end-to-end by tests/auth/*.spec.ts against the local stack).
test.describe('Auth API (anonymous, read-only)', () => {
  test('[TC-API-010] GET /api/auth/me without a session returns 401 @smoke', async ({
    request,
  }) => {
    const res = await request.get('/api/auth/me');
    expect(res.status(), 'an anonymous caller should not be treated as signed in').toBe(401);
  });
});
