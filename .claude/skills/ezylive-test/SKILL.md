---
name: ezylive-test
description: Test EzyLive (ezylive.ai site, app.ezylive.ai dashboard/studio/API) with the standalone Playwright + TypeScript framework in ~/Projects/ezylive-automation, explore the product headed, and report defects to Trello (duplicate-checked) and Discord. Use immediately whenever the user says "test ezylive", "test this" for EzyLive, "run the playwright/e2e tests", "smoke test", "explore the product", "check the full suite", or asks to verify an EzyLive feature or bug, or to report a defect to Trello/Discord.
---

# EzyLive test runner

Framework: `~/Projects/ezylive-automation` (always `cd` there). Read `README.md` and `CLAUDE.md` first. Start right
away; don't ask for setup details.

## 1. Pre-flight (only fix what's missing)

- `node_modules` missing → `npm install && npx playwright install chromium firefox webkit`.
- `.env` exists (copy `.env.example`). It may hold `EZY_EMAIL`/`EZY_PASSWORD` (signed-in project), `DISCORD_WEBHOOK_URL`,
  `TRELLO_*`. Never print them. No creds → only `public`/`api`/`auth` run; say so.

## 2. Projects

| Project                                    | Target   | What                                                                                                                         |
| ------------------------------------------ | -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `public`, `-firefox`, `-webkit`, `-mobile` | SITE_URL | marketing pages, CTAs, legal, 404, live pricing                                                                              |
| `api`                                      | APP_URL  | public read-only API checks                                                                                                  |
| `auth`                                     | APP_URL  | signed-out login flows (+ real login when creds are set)                                                                     |
| `setup` → `app`                            | APP_URL  | signed-in dashboard: destinations, recordings, team, settings, admin isolation, broadcast (only with `ALLOW_MUTATIONS=true`) |

## 3. Decide what to run

| User means                               | Run                                                   |
| ---------------------------------------- | ----------------------------------------------------- |
| everything                               | `npm test`                                            |
| smoke                                    | `npm run test:smoke`                                  |
| marketing site / API / login / dashboard | `test:public` · `test:api` · `test:auth` · `test:app` |
| watch it ("headed")                      | `npm run test:headed`                                 |
| from a VS Code snap terminal             | `npm run test:clean` (WebKit crashes otherwise)       |
| a feature without tests                  | explore it (step 4), add page object + spec, run      |

Use `--reporter=list` while iterating. A failure is a product bug **or** a stale test — reproduce by hand in
headed Chrome before reporting, and re-run once alone (production 429s under load cause false failures).

## 4. Explore the product (headed)

Throwaway Playwright script (scratchpad, not the repo) in headed Chrome: visit every route of the site and, if
logged in, the dashboard (`/`, `/recordings`, `/destinations`, `/team`, `/settings`, `/usage`, `/analytics`,
`/studio/...`); record console errors, 4xx/5xx, failed requests, broken images, missing headings; screenshot each.
Free-plan blur overlays on Analytics, 404 on `/admin` for non-admins and 429s are expected, not defects.

## 5. Add tests

Page object in `src/pages` + export + fixture; spec under `tests/<area>/` with a `[TC-…]` id; use `env` for hosts;
gate data-creating tests on `env.allowMutations` and clean up with `createdRooms`. `npm run typecheck && npm run lint`.

## 6. Report defects (Trello duplicate check → Discord)

Evidence (screenshot + log) → `defects/<ID>.json` → `npm run defect:check -- defects/<ID>.json` (**always first**; if a
card exists, say so instead of filing) → `npm run defect:report -- defects/<ID>.json`. Filing posts to Trello and
Discord and can't be unsent: ask the user before the first real filing of a session. If `TRELLO_*` is empty, say so and
stop — don't borrow another project's credentials.

## 7. Safety (production)

Read-only by default. No signups, checkout, plan changes, deleting accounts or anything on a real customer
account. Mutating tests only with `ALLOW_MUTATIONS=true` on a dedicated test account.

## 8. Finish

Tell the user: pass/fail/skipped per project, product bugs vs stale tests, new defects (Trello/Discord links or
"duplicate of …"), and anything blocked and what unblocks it.
