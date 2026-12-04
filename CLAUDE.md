# ezylive-automation — agent guide

Standalone Playwright framework for EzyLive. Read `README.md` for setup/commands; the `ezylive-test` skill
(`.claude/skills/ezylive-test/`) is the runbook for "test this / explore / report bugs".

## Rules

- Targets come from `.env` (`SITE_URL`, `APP_URL`); never hard-code hosts in tests — use `env` from `src/utils/env.ts`.
- Default runs are **read-only on production**. Tests that create data are gated by `env.allowMutations`, clean
  up via the `createdRooms` fixture, and must never run on a real customer account.
- Locators: role / label / placeholder / text — no CSS classes. Page Objects live in `src/pages` and are exposed
  as fixtures in `src/fixtures/test.ts`.
- Don't assert on uncaught JS errors per spec — the auto `pageErrors` fixture already fails any test that throws
  (a placeholder Stripe key error is allow-listed only when `env.isLocalApp`).
- Plan-/credential-specific tests use `test.skip(cond, 'reason')` so a missing prerequisite is visible, not silent.
- Production returns 429 under load: keep workers low, use `getWithRetry` / `PricingPage.gotoAndReadPlans`.
- A product bug is reported (see README), not hidden by weakening a test. Never baseline a buggy state as passing.
- `npm run typecheck` and `npm run lint` must pass.

## Secrets

`.env` is gitignored. Never print or commit `EZY_PASSWORD`, the Discord webhook or the Trello token, and never
reuse another project's Trello token without its owner's say-so.
