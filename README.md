# ezylive-automation

Playwright + TypeScript end-to-end framework for [EzyLive](https://ezylive.ai) (dashboard, studio, API, landing),
with a Claude Code skill (`ezylive-test`) and a Trello (duplicate-checked) + Discord defect reporter.

This repo holds **only the automation**. The local-stack projects drive the EzyLive monorepo's dev stack
(`.claude/skills/verify/scripts/up.sh`, dashboard/studio/API behind one origin on :4080, landing on :4003), so to run
them, copy these folders into a checkout of the monorepo at the same paths:

| Here | In the monorepo |
| --- | --- |
| `packages/e2e/` | `packages/e2e/` (workspace package `ezylive-e2e`) |
| `.claude/skills/ezylive-test/` | `.claude/skills/ezylive-test/` |
| `ci/*.yml` | `.github/workflows/` |

The production projects (`api`, `landing-live*`) only need the public sites. See `packages/e2e/README.md` for
commands and `packages/e2e/CLAUDE.md` for the rules. Secrets live in `packages/e2e/.env` (gitignored; template
`.env.example`).
