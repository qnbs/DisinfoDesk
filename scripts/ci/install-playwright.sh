#!/usr/bin/env bash
# Installs browsers for Playwright. The download can hang without an error, so that a job ended only at its own time
# limit (run 51455812295 on 23 December 2026). An attempt takes about half a minute and gets three.
#
# A stopped attempt can leave apt-get running as root. Without a waiting time, the next attempts fail at once at its
# lock (run 51506673290 on 24 December 2026); with it, they wait until it has finished.
set -u
if [ -n "${CI:-}" ] && [ -d /etc/apt/apt.conf.d ]; then
  echo 'DPkg::Lock::Timeout "120";' | sudo tee /etc/apt/apt.conf.d/90-lock-timeout > /dev/null
fi
for attempt in 1 2 3; do
  timeout --kill-after=10s 150s pnpm exec playwright install --with-deps "$@" && exit 0
  echo "::warning::Attempt $attempt to install the Playwright browsers failed or took too long."
done
exit 1
