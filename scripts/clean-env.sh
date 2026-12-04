#!/usr/bin/env bash
# Runs a command with VS Code's snap environment (SNAP*, GTK_*, GIO_*, XDG_DATA_DIRS, ...) removed.
# Those variables make Playwright's WebKit load snap's libpthread and die with "WebKit encountered an
# internal error" when tests are launched from a VS Code snap terminal. Harmless elsewhere.
# Usage: scripts/clean-env.sh npx playwright test
unset_args=()
while IFS= read -r name; do unset_args+=(-u "$name"); done < <(
  env | grep -E '^(SNAP|GIO_|GTK_|GDK_|GSETTINGS_|LOCPATH|XDG_DATA_DIRS|XDG_CONFIG_DIRS|XDG_DATA_HOME|XDG_CONFIG_HOME|XDG_CACHE_HOME)' | cut -d= -f1)
exec env "${unset_args[@]}" XDG_DATA_DIRS=/usr/local/share:/usr/share "$@"
