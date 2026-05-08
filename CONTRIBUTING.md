# Contributing to DisinfoDesk

Thank you for your interest in DisinfoDesk. This guide covers how to set up, propose changes, and contribute to the dataset responsibly.

> **Sensitive subject matter.** DisinfoDesk catalogs disinformation, conspiracy theories, and dangerous narratives. Contributions must follow [`data/STYLE_GUIDE.md`](data/STYLE_GUIDE.md) — neutral, evidence-based prose without ad-hominem framing of believers.

## Quick Start

```bash
git clone https://github.com/qnbs/DisinfoDesk.git
cd DisinfoDesk
pnpm install --frozen-lockfile
pnpm run dev          # → http://localhost:3000
```

Requires **Node ≥ 22.11** and **pnpm 11** (pinned via `packageManager` field).

## Branching

- `feat/<short-name>` — new feature
- `fix/<short-name>` — bug fix
- `docs/<short-name>` — documentation only
- `chore/<short-name>` — tooling, deps, CI
- `refactor/<short-name>` — code reshape, no behavior change
- `data/<short-name>` — dataset additions/edits

Always branch from `main`. Keep branches small and focused — one logical change per PR.

## Commit Messages — Conventional Commits

We use [Conventional Commits](https://www.conventionalcommits.org/). The first line follows:

```
<type>(<scope>): <subject>
```

Common types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `perf`, `style`, `build`, `ci`.

Examples:

- `feat(security): enforce age-gate at router level via ConsentGuard`
- `fix(state): persist satire slice and add redux-persist migrations`
- `docs: add SYSTEM_AUDIT_2026-05-07 and CLAUDE.md project guide`
- `data(esoteric): rewrite t1 (Flat Earth) per style guide §2`

The body explains *why*, not *what* (the diff already shows what). Wrap at 72 chars.

## PR Checklist

Before opening a PR:

- [ ] `pnpm run lint` — no new warnings (CI cap is 300, target is 0)
- [ ] `pnpm run typecheck` — clean
- [ ] `pnpm run test:ci` — all unit tests pass
- [ ] `pnpm run build` — production build succeeds (4–6 min on low-end hardware)
- [ ] Conventional Commits format
- [ ] No `.env`, secrets, or API keys committed
- [ ] No `dist/`, `coverage/`, or build artifacts committed
- [ ] For UI changes: tested in Chrome and one other browser
- [ ] For data changes: followed [`data/STYLE_GUIDE.md`](data/STYLE_GUIDE.md)

E2E and Lighthouse run in CI on push — do **not** run Playwright locally on low-end hardware. The cloud runner handles them.

## Dataset Contributions

Adding theories or media items? See [`data/STYLE_GUIDE.md`](data/STYLE_GUIDE.md) — seven rules covering tone, sourcing, and bias avoidance. The most common rejection reasons are:

1. Diagnosing believers ("Dunning-Kruger", "naïve", "delusional") — describe the claim, not the people who hold it.
2. Unsourced danger/falsehood claims — every adjective like "harmful" or "debunked" needs a citation.
3. Tone drift between EN and DE — same temperature in both languages.

To report an existing entry as biased, use the **Bias report** issue template. Provide the theory id, language, problematic sentence, suggested rewrite, and which style-guide rule applies.

## Project Structure

See README.md → "Project Structure" for the full tree. Key boundaries:

- AI provider calls go through `services/aiProviderService.ts` and `services/geminiService.ts` — never import `@google/genai` directly in components or slices.
- API keys are stored AES-256-GCM-encrypted in IndexedDB via `services/secureApiKeyService.ts` — never `.env`, never localStorage, never build-time injection.
- Persisted Redux state has per-slice version + migrations in `store/store.ts`. Bumping a slice's `version` requires adding a migration entry.
- Routes are added in `App.tsx` (lazy-import) + `components/Layout.tsx` (NavItem). Add EN/DE strings to `utils/translations.ts`.

## Tooling Tips

- **Image generation for icons:** ImageMagick (`convert -background none -density 384 in.svg -resize NxN out.png`) or `rsvg-convert` if installed. Tauri icons via `pnpm exec tauri icon path/to/master.png` (requires `@tauri-apps/cli`).
- **Testing a single Vitest file:** `pnpm exec vitest run __tests__/services/foo.test.ts`
- **Testing a single Playwright spec:** `pnpm exec playwright test e2e/onboarding.spec.ts`

## Code of Conduct

Participation is governed by [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) (Contributor Covenant 2.1). Reports go to .

## Security

Vulnerabilities should not be filed as public issues. See [SECURITY.md](SECURITY.md) for the responsible-disclosure process.

## License

By contributing, you agree your contributions are licensed under the [MIT License](LICENSE).
