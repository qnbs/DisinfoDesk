# DisinfoDesk Release Checklist (Executable)

## Purpose

This checklist turns `PRD.md` and `instructions.md` into release gates that can be checked.
Mark every item explicitly with `[x]`, `[ ]` or `N/A`.

## Use

- Fill in exactly one copy of this checklist per release candidate.
- Blocking items must never be marked "later".
- Give a short reason for `N/A`.
- For deviations: document the risk, the owner and the target date.

## Release metadata

- Release ID:
- Branch and commit:
- Date:
- Responsible:
- Scope (short description):
- Risk level (low, medium, high):

---

## Gate 0 - Scope and fit with the PRD

- [ ] The scope is consistent with `PRD.md` and aimed at its core goals.
- [ ] The non-goals of `PRD.md` are not addressed by accident.
- [ ] Changes to the behavior of the product are described clearly in the pull request and the changelog.
- [ ] If the scope shifted, `PRD.md` was updated.

**Evidence and notes:**

---

## Gate 1 - Security and data integrity (hard gate)

- [ ] No secrets or credentials in code, logs, snapshots or artifacts.
- [ ] Secrets are handled by the project's rules (key vault, no hard-coding).
- [ ] Input is validated or sanitized before AI calls, the DOM and persistence.
- [ ] Error handling contains no sensitive information.
- [ ] Persisted data stays encrypted, or embedded in the existing security architecture.
- [ ] Changes to persistence consider the integrity and migration paths.

**Security findings:**

---

## Gate 2 - Correctness and determinism (hard gate)

- [ ] Relevant tests were added or updated (the regression is covered).
- [ ] Tests run deterministically (no flaky side effects that depend on time or state).
- [ ] No failing test was commented out or skipped to force CI to pass.
- [ ] External dependencies are mocked or stubbed properly in tests.
- [ ] Critical flows are functionally traceable and reproducible.

**Test findings:**

---

## Gate 3 - Architecture and maintainability

- [ ] KISS and DRY are respected; no unnecessary leaps in abstraction.
- [ ] Responsibilities are clearly separated (UI, store, services, utilities).
- [ ] Complex logic moved from the UI into testable modules.
- [ ] File sizes and module boundaries are justifiable; no uncontrolled monoliths.
- [ ] New integrations are encapsulated, not spread across the component tree.

**Architecture findings:**

---

## Gate 4 - UX, accessibility and product quality

- [ ] UI behavior is consistent with the existing interaction logic.
- [ ] New or changed views have semantics and keyboard operation.
- [ ] Interactive elements have focus states and touch targets.
- [ ] Communication with users (errors, notices, empty states) is clear and useful.
- [ ] Relevant PWA and offline paths did not regress.
- [ ] The creative identity is preserved (`AGENTS.md`): an atmospheric, playful or showcase element was removed only for deception, fabricated functionality, unsupported claims, implementation defects or genuinely unnecessary complexity, and its creative concept was kept or redesigned where possible.

**UX and accessibility findings:**

---

## Gate 5 - Performance and stability

- [ ] No obvious regression in bundle size or load time from the new changes.
- [ ] Compute-heavy logic stays in suitable layers (for example workers or services).
- [ ] Caching and routing strategies stay consistent and sensible.
- [ ] The critical error rate and runtime risks are assessed.

**Performance findings:**

---

## Gate 6 - Documentation and traceability

- [ ] `CHANGELOG.md`: the entries of `[Unreleased]` moved into the section of the version (dated with the tag), the comparison links adjusted, remaining entries kept; `docs/releases/<version>.md` derived from it.
- [ ] Relevant changes to the architecture or workflows are documented.
- [ ] Strategic decisions are recorded in their issues and pull requests.
- [ ] `PRD.md` was adapted if the scope or product assumptions changed.
- [ ] `instructions.md` was adapted if operational norms changed.
- [ ] If needed: `.cursor/rules/*.mdc` were extended or updated.
- [ ] Changes to UI strings: DE/EN parity checked (the tests in `apps/web/__tests__/locales/`, `docs/I18N_MIGRATION.md`).
- [ ] `docs/INDEX.md` and the current system audit (`docs/SYSTEM_AUDIT_2026-12-01.md`) updated after changes to the architecture or status.
- [ ] After **large changes to modules or the architecture**: `graphify update .` (or `pnpm run graphify:update`) was run, and `docs/GRAPHIFY_MCP.md` or `graphify-out/GRAPH_REPORT.md` is linked for reviewers if useful.

**Documentation findings:**

---

## Gate 7 - CI/CD and release approval

- [ ] Lint passes (`--max-warnings 0`; no acceptance of risk for warnings).
- [ ] Typecheck passes (blocking in CI).
- [ ] Unit and integration tests pass (`test:ci`; coverage thresholds in `vitest.config.ts`).
- [ ] E2E passes for the affected core paths (`pnpm run test:e2e`; `e2e/a11y.spec.ts` for UI changes).
- [ ] The desktop rehearsal (`tauri.yml` by `workflow_dispatch`) is green on the commit to be tagged, with its annotations read.
- [ ] Open risks are named openly and accepted.
- [ ] A rollback plan exists for critical releases.

**CI/CD findings:**

---

## Hard-stop criteria (no approval)

- [ ] A leaked secret, or a suspected exposure of credentials.
- [ ] Data integrity cannot be shown (migration, retention or encryption broken).
- [ ] Critical tests are red, or green only through a workaround.
- [ ] Unresolved high-risk regressions in core flows.

If any of the items above applies: **stop the release**.

---

## Approval decision

- Result: `GO` / `NO-GO`
- Decided by:
- Date and time:
- Remaining risks:
- Follow-up issues and tasks:

## Short retrospective (optional)

- What went particularly well:
- What was tight or risky:
- What we improve before the next release:
