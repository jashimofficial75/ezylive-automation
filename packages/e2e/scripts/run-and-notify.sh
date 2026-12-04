#!/usr/bin/env bash
# Runs Playwright (args passed through), builds the defect report (test-cases/bugs.ts +
# reports/results.json), posts a one-message summary to Discord, and keeps Playwright's exit code.
set -uo pipefail
cd "$(dirname "$0")/.."

npx playwright test "$@"
code=$?

pnpm run report:cases && pnpm run notify

exit $code
