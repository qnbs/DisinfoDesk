# Major Upgrade Preparation — 2026-05

> **Historical plan (2026-05).** The upgrade waves below have been carried out since (Vite 8, Vitest 4, TypeScript 6,
> React Router 7, ESLint 10, lucide-react 1). Translated from German on 2026-12-02; the content is unchanged, except
> that the links of the risk hotspots now resolve from this folder.

## Goal

This preparation is meant for the next **plan-mode run**, to carry out large upgrades safely, quickly and in clearly
separated waves.

## Current state (after housekeeping)

- Package manager: `pnpm@11.0.5` with the Node runtime guard `>=22.11.0` in [`package.json`](../../package.json).
- Supply-chain guard: `minimumReleaseAge: 4320` in [`pnpm-workspace.yaml`](../../pnpm-workspace.yaml).
- Knowledge graph and Cursor MCP: [`docs/GRAPHIFY_MCP.md`](../../docs/GRAPHIFY_MCP.md), optional CI: [`.github/workflows/graphify-graph.yml`](../../.github/workflows/graphify-graph.yml).
- CI already based on pnpm in:
  - [`.github/workflows/ci-cd.yml`](../../.github/workflows/ci-cd.yml)
  - [`.github/workflows/e2e.yml`](../../.github/workflows/e2e.yml)
  - [`.github/workflows/codeql.yml`](../../.github/workflows/codeql.yml)
  - [`.github/workflows/tauri.yml`](../../.github/workflows/tauri.yml)
  - optional: [`.github/workflows/graphify-graph.yml`](../../.github/workflows/graphify-graph.yml) (manual)

## Open major candidates (from `pnpm outdated --long`)

### High relevance, higher risk

- `vite` `6.4.1 -> 8.0.10`
- `vitest` `2.1.9 -> 4.1.5`
- `@vitest/coverage-v8` `2.1.9 -> 4.1.5`
- `typescript` `5.8.3 -> 6.0.3`
- `react-router-dom` `6.30.3 -> 7.14.2`
- `eslint` `9.39.4 -> 10.3.0`
- `@eslint/js` `9.39.4 -> 10.0.1`
- `eslint-plugin-react-hooks` `5.2.0 -> 7.1.1`

### Medium relevance, medium risk

- `jsdom` `25.0.1 -> 29.1.1`
- `@types/node` `22.19.15 -> 25.6.0`
- `globals` `15.15.0 -> 17.6.0`

### Potentially large migration effort despite "only" a major version

- `lucide-react` `0.555.0 -> 1.14.0` (check icon exports, tree shaking and API changes)

## Architecture risk hotspots in the repository

- The router migration touches the `createHashRouter` flow in [`apps/web/App.tsx`](../../apps/web/App.tsx) and the page navigation.
- The build stack depends on Vite, SWC and the PWA plugin in [`apps/web/vite.config.ts`](../../apps/web/vite.config.ts).
- E2E is sensitive to the timing of the onboarding and dialogs (`apps/web/e2e/app.spec.ts`).
- The Tauri build depends on the frontend build commands in [`src-tauri/tauri.conf.json`](../../src-tauri/tauri.conf.json).

## Recommended upgrade waves (best for review and rollback)

### Wave A — linting stack

- `eslint`, `@eslint/js`, `eslint-plugin-react-hooks`, `globals`
- Goal: stable lint, no runtime change.
- Gate:
  - `pnpm run lint`
  - `pnpm exec tsc --noEmit`

### Wave B — test stack

- `vitest`, `@vitest/coverage-v8`, `jsdom`
- Goal: unit and integration tests on the new runner.
- Gate:
  - `pnpm run test:ci`
  - `pnpm run lint`

### Wave C — build stack

- `vite`, plus compatible plugin updates if needed (`@vitejs/plugin-react-swc`, `vite-plugin-pwa` only if necessary)
- Goal: stable build, preview and PWA.
- Gate:
  - `pnpm run build`
  - `pnpm run preview` smoke test
  - Cloud CI: E2E

### Wave D — type stack

- `typescript`, `@types/node`
- Goal: stable type checking and tooling API.
- Gate:
  - `pnpm exec tsc --noEmit`
  - `pnpm run test:ci`

### Wave E — router and UI majors

- `react-router-dom@7`, optionally `lucide-react@1` separately
- Goal: stable navigation, lazy routes and hash routing.
- Gate:
  - `pnpm run build`
  - Cloud CI E2E (path and dialog scenarios)
  - Manual navigation smoke tests

## Recommended order

1. A (lint)
2. B (test)
3. D (TypeScript)
4. C (Vite)
5. E (router and Lucide)

Reason: stabilize the development and diagnostic tools first, then the compiler and build, then routing and UI (the
highest risk for users).

## Operating protocol for each wave

- One branch per wave: `chore/upgrade-wave-<letter>-<topic>`
- Before the change: `git add -A && git commit -m "pre-wave-<letter>"`
- After the change: commit only the affected lockfile and configuration files
- No heavy local runs: E2E only in cloud CI

## Prepared plan-mode input (copy and paste)

"Create a detailed execution plan for **wave <A|B|C|D|E>** from `.cursor/plans/major_upgrade_prep_2026-05.md`.
Follow the wave protocol strictly, carry out only this wave (no scope creep), and define concrete file edits,
validation commands and rollback steps. E2E and heavy runs only in cloud CI."

## What was deliberately NOT done yet

- No major upgrades implemented.
- No change to the Dependabot configuration.
- No change to the CI structure outside the already merged pnpm migration.
