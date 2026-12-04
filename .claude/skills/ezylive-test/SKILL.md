---
name: ezylive-test
description: Test EzyLive (dashboard + studio + API on the local stack, and the ezylive.ai landing site) with the Playwright + TypeScript framework in packages/e2e, explore the product headed, and report defects to Trello (duplicate-checked) and Discord. Use immediately whenever the user says "test ezylive", "test this" while working in this repo, "run the e2e / playwright tests", "smoke test", "explore the product", "check the full suite", or asks to verify an EzyLive feature or bug, or to report a defect to Trello/Discord.
---

# EzyLive test runner

Framework: `packages/e2e` (package `ezylive-e2e`). Read `packages/e2e/CLAUDE.md` for the rules and
`packages/e2e/README.md` for commands. Start right away; don't ask for setup details.

## 1. Pre-flight (only fix what's missing)
- Node 24 (`nvm use 24`, repo needs ≥ 24); `pnpm install` at the **repo root** only.
- Browsers: `pnpm --filter ezylive-e2e exec playwright install chromium firefox webkit`.
- Docker running (`systemctl --user start docker-desktop` if the daemon is down).
- Stack: `.claude/skills/verify/scripts/up.sh` then `doctor.sh` (all `ok`). `next dev` may stop once on
  an upgrade notice at first start — just rerun `up.sh`; don't run `next upgrade` unprompted.
- `packages/e2e/.env`: `DISCORD_WEBHOOK_URL`, `TRELLO_*` (see `.env.example`). Never print them.

## 2. Projects
| Project | Target | What |
|---|---|---|
| `setup` | local :4080 | signs up one account per signed-in project, saves `.auth/*.json` |
| `auth` | local | signup + login |
| `broadcast` | local | create a broadcast → studio pre-join (stops before LiveKit) |
| `dashboard` | local | destinations, team, settings, recordings, admin isolation |
| `landing` | local :4003 | live pricing |
| `api`, `landing-live`, `-firefox`, `-webkit`, `-mobile` | **production** | read-only public checks |

## 3. Decide what to run (from the repo root)
| User means | Run |
|---|---|
| everything on the local stack (PR gate) | `pnpm --filter ezylive-e2e test` |
| production site/API | `pnpm --filter ezylive-e2e test:prod` |
| both | `pnpm --filter ezylive-e2e test:all` |
| smoke | `pnpm --filter ezylive-e2e test:smoke` |
| watch it run ("headed") | add `--headed` (`test:headed`) |
| one area | `test:auth` · `test:broadcast` · `test:landing` · `test:api` |
| from a VS Code snap terminal | `test:clean` (WebKit needs the snap env stripped) |

Use `--reporter=list` while iterating. A failing test is a product bug **or** a stale test — triage before
reporting: reproduce by hand in headed Chrome, read the app code, check `test-cases/bugs.ts`.

## 4. Explore the product (headed)
Drive `http://localhost:4080` (dashboard, `/studio/*`, `/api/*`) and `http://localhost:4003` (landing) in
headed Chrome with a throwaway Playwright script (keep it in the scratchpad, not the repo): visit every
route, record console errors, 4xx/5xx responses, failed requests, broken images and missing headings, and
screenshot each page. Routes: `apps/dashboard/app/**/page.tsx`, `apps/studio/app/**/page.tsx`,
`apps/landing/src/pages/`. Local-only noise is not a defect (placeholder Stripe key, `landing.ezylive.localhost`
redirects, 404 on `/admin` for non-admins, blurred demo analytics on Free).

## 5. Add tests
Page object in `src/pages` + export + fixture in `src/fixtures/test.ts`; spec under `tests/<area>/` with a
`[TC-…]` id. Clean up what you create (`createdRooms`). `pnpm --filter ezylive-e2e typecheck lint` must pass.

## 6. Report defects (Trello duplicate check → Discord)
Follow "Reporting a defect" in `packages/e2e/CLAUDE.md`: evidence (screenshot + log) →
`defects/<ID>.json` → `defect:check` → `defect:report`. **Always run `defect:check` first**; if a card exists,
say so instead of filing. Ask the user before the first real filing of a session (it posts to Trello and Discord,
which can't be unsent). If `TRELLO_*` is empty, say so and stop — don't borrow another project's credentials.

## 7. Safety
Local stack: free to create/delete test data. Production projects are read-only: no signups, no checkout, no
mutations. Stripe is placeholder-only locally — paid flows aren't testable.

## 8. Finish
Tell the user: pass/fail counts per project, which failures were product bugs vs stale tests, new defects
(with Trello/Discord links or "duplicate of …"), and anything blocked and what unblocks it.
