# ezylive-e2e — Playwright framework

Guide for humans and agents working in `packages/e2e`. Setup, commands and layout are in `README.md`; the
`ezylive-test` skill (`.claude/skills/ezylive-test/`) is the runbook for "test this / explore / report bugs".

## Rules of thumb

- **Local-stack projects** (`setup`, `auth`, `broadcast`, `dashboard`, `landing`) need the stack up
  (`.claude/skills/verify/scripts/up.sh`, then `doctor.sh`) and Node 24 (`nvm use 24`). `pnpm test` runs
  exactly these — it is what the PR gate runs.
- **Production projects** (`api`, `landing-live*`) hit ezylive.ai / app.ezylive.ai read-only. Run them with
  `pnpm test:prod` (2 workers) — production rate-limits per IP (429).
- From a VS Code *snap* terminal WebKit crashes; use `pnpm test:clean` / `scripts/clean-env.sh`.
- Specs: `tests/<area>/*.spec.ts`, title `[TC-AREA-NNN] … @smoke`. Locators are role/label/placeholder
  (no CSS classes) and live in `src/pages/` page objects, exported from `src/pages/index.ts` and exposed
  as fixtures in `src/fixtures/test.ts`.
- Don't assert on uncaught JS errors per spec — the auto `pageErrors` fixture already fails any test that
  throws. Local-only noise (placeholder Stripe key) is allow-listed there, gated on `env.isLocalStack`.
- Anything a test creates must be cleaned up: push room ids into the `createdRooms` fixture. Accounts can't
  be deleted via the API (local DB only; `up.sh --fresh` wipes it).
- Each signed-in project has its own account/session (`.auth/<project>.json`, made in `tests/auth.setup.ts`).
- A known product bug is recorded in `test-cases/bugs.ts`, not "fixed" by weakening a test. Never baseline a
  buggy state as passing.
- `pnpm --filter ezylive-e2e typecheck` and `lint` must pass (CI runs both).

## Secrets / env

`packages/e2e/.env` (gitignored; template `.env.example`) holds `DISCORD_WEBHOOK_URL` and the Trello
settings (`TRELLO_KEY`, `TRELLO_TOKEN`, `TRELLO_BOARD_ID`, `TRELLO_LIST_NAME`, `TRELLO_REPORTER`). Never
print or commit them, and never reuse another project's Trello token without the owner's say-so.

## Reporting a defect

1. Reproduce it; capture a screenshot **and** a console/network log into `reports/evidence/`.
2. Copy `defects/_template.json` to `defects/<ID>.json` and fill it in (distinctive `keywords` drive the
   duplicate check).
3. `pnpm --filter ezylive-e2e defect:check defects/<ID>.json` — duplicate check only.
4. `pnpm --filter ezylive-e2e defect:report defects/<ID>.json` — files the Trello card if new (or reports
   the existing card) and posts to Discord. Filing is outward-facing: confirm with the user first.
