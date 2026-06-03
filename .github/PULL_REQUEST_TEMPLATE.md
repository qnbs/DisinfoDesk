<!-- Thanks for your contribution! Please fill out the sections below. -->

## Summary

<!-- One paragraph: what does this PR change and why? -->

## Type of Change

<!-- Check all that apply -->

- [ ] `feat` — new feature
- [ ] `fix` — bug fix
- [ ] `docs` — documentation only
- [ ] `chore` — tooling, deps, CI
- [ ] `refactor` — code reshape, no behavior change
- [ ] `test` — adding or updating tests
- [ ] `perf` — performance improvement
- [ ] `data` — dataset addition or edit (theories, media, authors)

## Tested

<!-- How did you test this? Mark all that apply. Prefer `pnpm run ci:local` — see docs/CI.md -->

- [ ] `pnpm run ci:local` passes (lint → typecheck → test:coverage → build)
- [ ] `pnpm run test:e2e` passes (for UI/routing changes)
- [ ] `pnpm run ci:predeploy` passes (for Lighthouse/bundle budget changes)
- [ ] Manually tested in Chrome
- [ ] Manually tested in one other browser (Firefox / Safari / Edge)
- [ ] For UI: respects `prefers-reduced-motion`
- [ ] For UI strings: updated both `apps/web/locales/de/` and `apps/web/locales/en/` (parity test)
- [ ] For data: followed [`apps/web/data/STYLE_GUIDE.md`](../apps/web/data/STYLE_GUIDE.md)

## Screenshots / Recordings

<!-- For UI changes, please include before/after screenshots or a short clip. Optional but appreciated. -->

## Related Issues

<!-- Link any issues this PR closes: "Closes #123" -->

## Checklist

- [ ] Commits follow [Conventional Commits](https://www.conventionalcommits.org/) format
- [ ] No `.env`, secrets, or API keys included
- [ ] No build artifacts (`apps/web/dist/`, `apps/web/coverage/`, `playwright-report/`) committed
- [ ] Documentation updated where relevant (README, CONTRIBUTING, code comments)
- [ ] Self-reviewed the diff one last time

## Notes for Reviewers

<!-- Anything reviewers should know up front: trade-offs, follow-ups, things you considered and rejected. -->
