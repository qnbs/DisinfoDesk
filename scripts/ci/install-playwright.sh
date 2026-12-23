#!/usr/bin/env bash
# Installs browsers for Playwright. The download can hang without an error, so that a job ended only at its own time
# limit (run 51455812295 on 23 December 2026). An attempt takes about half a minute and gets three.
set -u
for attempt in 1 2 3; do
  timeout --kill-after=10s 150s pnpm exec playwright install --with-deps "$@" && exit 0
  echo "::warning::Attempt $attempt to install the Playwright browsers failed or took too long."
done
exit 1
