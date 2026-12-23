---
name: verify
description: Try a visible change of DisinfoDesk in a real browser before calling it done - dark and light, phone and desktop, German and English, no console errors. Use after changing a component, page, style, text or stored data, and before merging such a pull request. Not for changes to CI, docs or types only.
---

# Verify a change in the real app

Tests show that code does what its author expected. This shows what a user gets. The computer of the owner is weak:
locally only the changed flow in two combinations, everything else in GitHub Actions.

## 1. Local: the changed flow

```bash
free -m                       # less than about 1 GB available: go to step 2
pnpm run build && (pnpm run preview > /tmp/preview.log 2>&1 &)     # build first, about a minute
timeout 30 sh -c 'until curl -sf http://localhost:4173/DisinfoDesk/ > /dev/null; do sleep 1; done' || { cat /tmp/preview.log; false; }
SNAPSHOT_BASE=http://localhost:4173/DisinfoDesk/ SNAPSHOT_ROUTES=archive,settings SNAPSHOT_SCREENS=2 SNAPSHOT_FILMS=false \
  SNAPSHOT_CELLS=dark-de-desktop,light-en-mobile SNAPSHOT_CALM=true REQUIRE_CLEAN_CONSOLE=true \
  node scripts/visual/snapshots.mjs <scratch-dir>
```

Run nothing else that is heavy at the same time. `SNAPSHOT_CALM` turns motion off, because the computer has no graphics
card for it; judge motion in step 2. The two combinations cover both appearances, languages and sizes once. **Open the pictures and look at them:** cut-off or
overlapping text, weak contrast, the wrong language, empty areas. Check that the changed part is in a picture at all;
`SNAPSHOT_SCREENS` limits how many screens down the page they go. If the preview does not start, stop and read its log.

Pictures show pages, not actions. For the flow itself, write a short Playwright script (or run the matching file in
`apps/web/e2e/` with `E2E_BASE_URL=http://localhost:4173/DisinfoDesk/`) and do what a user would do: click, type, reload,
go back, cancel. Intercept AI providers as in `apps/web/e2e/aiMocks.ts`; never use a real key. Then stop the preview.

## 2. GitHub Actions: all combinations

```bash
gh workflow run visual-snapshots.yml --ref <branch> -f target=<full-sha> -f routes=archive,settings \
  -f films=false -f require_clean_console=true
gh run download <run-id> -D <scratch-dir>
```

If something moves differently after the change, use `-f films=true` and watch the films, also the one with reduced
motion. Twelve combinations of appearance, language and size. The run fails on a console error. Look at the pictures of the
changed pages. The end-to-end tests run on every pull request anyway.

## 3. Report

Name in the pull request what was tried, in which combinations, and what was not. A flow that nobody tried is
"not tested", not "works". A defect that you find belongs in the same pull request with a test, or in an issue.
