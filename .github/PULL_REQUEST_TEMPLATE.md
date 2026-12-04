<!-- Thanks for your contribution! Please fill out the sections below. -->

## Summary

<!-- State the user/developer-visible result and why it is needed. -->

## Acceptance, Scope, and Risk

- Observable acceptance:
- Out of scope:
- Risk and rollback:
- Related issues:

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

<!-- Record actual commands or hosted run URLs, result, and any relevant limitation. -->

| Command or workflow run | Result | Scope or limitation |
| --- | --- | --- |
|  |  |  |

- [ ] Local CPU/memory pressure was considered before expensive checks; heavy local commands were run serially.
- [ ] Full CI/E2E/native matrix is linked below or will run on the PR head.

- [ ] `pnpm run lint` clean
- [ ] `pnpm run typecheck` clean
- [ ] `pnpm run test:ci` passes
- [ ] `pnpm run test:e2e` passes (for UI/routing changes)
- [ ] `pnpm run build` succeeds
- [ ] Manually tested in Chrome
- [ ] Manually tested in one other browser (Firefox / Safari / Edge)
- [ ] For UI: respects `prefers-reduced-motion`
- [ ] For UI strings: updated both `apps/web/locales/de/` and `apps/web/locales/en/` (parity test)
- [ ] For data: followed [`apps/web/data/STYLE_GUIDE.md`](../apps/web/data/STYLE_GUIDE.md)

## Screenshots / Recordings

<!-- For UI changes, attach evidence from the running application: current/before and after for each changed route, desktop and mobile, DE and EN. For creative restoration compare historical original, current, and proposal. Include a short motion recording and reduced-motion behavior when animation changes. Mockups alone are not evidence. Write "Not applicable" for non-UI changes. -->

## Exact-Head Qualification

<!-- Complete before merge; requalify after every push. -->

- Qualified head SHA:
- Current ruleset and required contexts:
- Required context conclusions and exact run links:
- Mergeability and conversation-resolution state:

## Related Issues

<!-- Link any issues this PR closes: "Closes #123" -->

## Checklist

- [ ] Commits follow [Conventional Commits](https://www.conventionalcommits.org/) format
- [ ] Commits use the existing authorized signing configuration
- [ ] No credentials, personal names/emails, private research or user data, or local filesystem paths in public text/artifacts
- [ ] Screenshots and fixtures use synthetic data and contain no secrets
- [ ] No build artifacts (`apps/web/dist/`, `apps/web/coverage/`, `playwright-report/`) committed
- [ ] Documentation updated where relevant (README, CONTRIBUTING, code comments)
- [ ] `CHANGELOG.md` updated under `[Unreleased]`, or no entry needed because: <!-- reason -->
- [ ] Self-reviewed the diff one last time

## Review Disposition

<!-- Inspect full review bodies, inline threads (including outside-diff/outdated comments that still apply), top-level comments, annotations, and automated findings/nitpicks. Fix actionable findings or explain false positives with evidence, reply and resolve applicable threads. Do not invent an approval quota beyond the active ruleset. -->

- Review surfaces inspected on the qualified head:
- Findings fixed or evidence-backed dispositions:
- Applicable unresolved threads remaining at qualification: <!-- enter count; must be 0 -->
- Remaining limitations or follow-ups:
