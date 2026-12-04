# ezylive-e2e

Playwright + TypeScript end-to-end tests for the EzyLive monorepo (dashboard, studio, api,
landing), driven through the local stack the `.claude/skills/verify/` skill already knows how to
run. See the root `CLAUDE.md` for the monorepo layout.

## Setup

```bash
# once: Playwright's browsers
pnpm --filter ezylive-e2e exec playwright install chromium firefox webkit

# start the local stack (docker: MySQL/Redis/proxy, then all four apps via turbo dev)
.claude/skills/verify/scripts/up.sh
.claude/skills/verify/scripts/doctor.sh   # confirm it's actually up
```

Copy `.env.example` to `.env` if you want a Discord summary posted after a run
(`DISCORD_WEBHOOK_URL`) — tests themselves need no env vars against a locally started stack.

## Running

```bash
pnpm --filter ezylive-e2e test              # local-stack projects only (what CI runs on PRs)
pnpm --filter ezylive-e2e test:prod         # production projects (api + landing-live*), 2 workers to stay under its rate limit
pnpm --filter ezylive-e2e test:all          # both
pnpm --filter ezylive-e2e test:smoke        # @smoke-tagged tests only
pnpm --filter ezylive-e2e test:auth         # signup + login
pnpm --filter ezylive-e2e test:broadcast    # create a broadcast -> studio pre-join
pnpm --filter ezylive-e2e test:landing      # landing live pricing (its own origin, :4003)
pnpm --filter ezylive-e2e test:headed       # watch it run
pnpm --filter ezylive-e2e test:clean       # same as test, minus VS Code snap env vars (needed for WebKit from a VS Code terminal)
pnpm --filter ezylive-e2e test:ui           # Playwright's UI mode
pnpm --filter ezylive-e2e test:full         # run + build report + post a Discord summary
```

`.claude/skills/verify/scripts/down.sh` tears the stack back down afterwards.

## How it's organized

- `src/pages/` — Page Object Model (role/label/placeholder locators, no CSS classes); `src/pages/index.ts` barrels them.
- `src/fixtures/test.ts` — `test.extend` composing page objects, an `api`/`anonApi` REST client (`src/api/ApiClient.ts`), and an `pageErrors` auto-fixture that collects uncaught JS exceptions.
- `src/utils/env.ts` / `src/utils/devLog.ts` — env config, and reading the signup code from `.verify/run/dev.log` (local signup never emails — `MAIL_ENABLED=false`).
- `tests/auth.setup.ts` — the `setup` project: signs up a fresh account once, saves one session per project (`.auth/broadcast.json`, `.auth/dashboard.json`) so `broadcast` and `dashboard` never share a studio (`playwright.config.ts` projects: `setup`, `auth`, `broadcast`, `landing`).
- `tests/<area>/*.spec.ts` — one `describe` per journey; test titles carry a stable `[TC-ID]` and `@smoke`/other tags (`playwright test --grep @smoke`).
- `test-cases/bugs.ts` — defects recorded from code review and live runs; `scripts/build-report.ts` merges it with the Playwright JSON results into `reports/report.json`, and `scripts/notify-discord.ts` posts a one-message summary from it.

## What can't be verified locally

Same limits as the verify skill: no real Stripe (paid signup), no LiveKit camera/mic ("Join
Studio" stops at the pre-join screen), no real email, no recording uploads. Landing's "admin price
change without a rebuild" claim needs a *built* site, not `astro dev` — this suite's pricing test
only proves the browser-side `/api/plans` patch, not that specific sub-claim.

## Test data

Local signups can't be deleted through the API, so each run leaves two `e2e-*@ezylive.test` accounts in the
local DB (`up.sh --fresh` wipes it). Rooms created by a test are deleted after it via the `createdRooms`
fixture. The `api` / `landing-live*` projects are read-only and use `getWithRetry` to back off on 429s.
