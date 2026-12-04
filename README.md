# ezylive-automation

Standalone Playwright + TypeScript end-to-end framework for **EzyLive** — the marketing site
(`ezylive.ai`) and the app (`app.ezylive.ai`: dashboard, `/studio/*`, `/api/*`). No dependency on the
product's source repo: it drives the live sites (or any single-origin dev stack) through URLs in `.env`.

## Setup

```bash
nvm use 24                      # Node >= 20 works; 24 matches the product
npm install
npx playwright install chromium firefox webkit
cp .env.example .env            # then fill it in (see below)
```

`.env` (gitignored):

| Variable                     | Purpose                                                                                                                                      |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL` / `APP_URL`       | Targets. Default `https://ezylive.ai` / `https://app.ezylive.ai`. A local single-origin stack (`http://localhost:4080`) works for `APP_URL`. |
| `EZY_EMAIL` / `EZY_PASSWORD` | A dedicated test login. Without it only `public`, `api`, `auth` run.                                                                         |
| `EZY_PLAN`                   | `free` (default) or `paid` — plan-specific checks run only for `free`.                                                                       |
| `ALLOW_MUTATIONS`            | `true` to run tests that create data (a broadcast; cleaned up after). Never on a real customer account.                                      |
| `DISCORD_WEBHOOK_URL`        | Run summaries and defect posts. Optional.                                                                                                    |
| `TRELLO_*`                   | Defect filing (see below). Optional.                                                                                                         |

## Run

```bash
npm test                 # everything that applies (signed-in projects only if creds are set)
npm run test:smoke       # @smoke tests
npm run test:public      # marketing site: Chromium, Firefox, WebKit, mobile (Pixel 7)
npm run test:api         # public read-only API checks
npm run test:auth        # signed-out login flows
npm run test:app         # signed-in dashboard (needs EZY_EMAIL / EZY_PASSWORD)
npm run test:headed      # watch it run
npm run test:clean       # from a VS Code *snap* terminal (WebKit needs the snap env stripped)
npm run report           # open the HTML report
npm run notify           # post the last run's summary to Discord
npm run typecheck && npm run lint
```

## Layout

- `playwright.config.ts` — projects: `public`, `public-firefox`, `public-webkit`, `public-mobile`, `api`, `auth`,
  and (when creds exist) `setup` → `app`.
- `src/pages/` — Page Objects (role/label/placeholder locators); exported from `src/pages/index.ts`.
- `src/fixtures/test.ts` — `test.extend` with the page objects, `api` / `anonApi` clients, `createdRooms`
  (deletes rooms a test made) and an auto `pageErrors` fixture that fails any test on an uncaught JS error.
- `src/api/` — `ApiClient`, and `getWithRetry` (backs off on 429).
- `tests/<area>/*.spec.ts` — titles carry `[TC-AREA-NNN]` and tags (`@smoke`).
- `scripts/` — `report-defect.ts` (Trello + Discord), `notify-discord.ts`, `clean-env.sh`.
- `.claude/skills/ezylive-test/` — Claude Code skill: run, explore, report.

## Production etiquette

Production rate-limits per IP (HTTP 429), so concurrency is capped (3 workers, 2 in CI) and the API/pricing
checks retry on 429. The default run is read-only; nothing signs up, checks out or deletes anything.
Paid flows (real Stripe checkout) and live studio sessions (camera/mic, media server) are not covered.

## Reporting defects (Trello duplicate check → Discord)

1. Reproduce; capture a screenshot **and** a console/network log.
2. `cp defects/_template.json defects/<ID>.json` and fill it in (distinctive `keywords` drive the duplicate check).
3. `npm run defect:check -- defects/<ID>.json` — searches the board (archived cards included); writes nothing.
4. `npm run defect:report -- defects/<ID>.json` — files the card if new (or reports the existing one) and posts to Discord.

Needs `TRELLO_KEY`, `TRELLO_TOKEN`, `TRELLO_BOARD_ID`, `TRELLO_LIST_NAME` (+ optional `TRELLO_REPORTER`).
