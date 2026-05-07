# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is **pnpm 11** (locked via `packageManager` in `package.json`); Node ≥ 22.11.

```bash
pnpm install --frozen-lockfile
pnpm run dev          # Vite dev server, port 3000, host 0.0.0.0, HMR
pnpm run build        # Production build (manual chunks, CSP injection)
pnpm run preview      # Serve the built bundle
pnpm run lint         # ESLint (max 300 warnings allowed; CI fails above)
pnpm run lint:fix
pnpm run typecheck    # tsc --noEmit (strict; non-blocking in CI)
pnpm run test         # Vitest watch
pnpm run test:ci      # Vitest single run (verbose)
pnpm run test:coverage
pnpm run test:e2e     # Playwright; UI: pnpm run test:e2e:ui
pnpm run predeploy    # lint + typecheck + build (run before deploy)
```

Run a single Vitest file: `pnpm exec vitest run __tests__/services/geminiService.test.ts`
Run a single Playwright spec: `pnpm exec playwright test e2e/onboarding.spec.ts`

## Architecture

**Root-level React 19 + TypeScript + Vite SPA — there is no `src/` directory.** Entry: `index.tsx` → `App.tsx` → `components/Layout.tsx`. Routing is hash-based (`createHashRouter`) for GitHub Pages deep-link compatibility, with a `404.html` fallback. All ~20 routes are lazy-loaded.

### State & Persistence
- Redux Toolkit-first; always use the typed `useAppDispatch` / `useAppSelector` from `store/hooks.ts`.
- Slices live in `store/slices/` (settings, theories, authors, simulation, satire, ui).
- **`theoriesSlice`** uses `createEntityAdapter` with **dual-language stores**: `entitiesDe` and `entitiesEn` (normalized, sorted by popularity). `syncStaticData()` (called from `Layout.tsx` on mount) refreshes static theories while preserving `isUserCreated` records.
- **Undo/redo**: `redux-undo` wraps **only** the `simulation` reducer (50-frame limit, excludes `resetParams`).
- **Persistence**: `redux-persist` with an IndexedDB adapter (`dbService.reduxStorage`). Persist configs live in `store/store.ts` with **per-slice whitelists** and version numbers — when adding a persisted field, add it to the relevant `whitelist` and bump the `version`.
- **RTK Query** (`store/api/aiApi.ts`) wraps AI calls via `fakeBaseQuery` + `queryFn` over service functions. Cache tags: `Analysis` (by theoryId+language), `Image`, `Satire`. `keepUnusedDataFor: 600`.

### AI Provider Architecture (critical boundary)
Provider selection is `settings.aiProvider`, type `AIProvider = 'gemini' | 'xai' | 'anthropic' | 'ollama'` (in `types/state.ts`). Chrome Built-in AI is also supported. **Components and slices must never import `@google/genai` directly** — go through services:

- `services/geminiService.ts` — Google Gemini (`@google/genai` SDK). Models: `gemini-3.1-flash`, `gemini-3.1-pro`, `gemini-3.1-flash-image`. Includes defensive `cleanJsonOutput()` and `flattenToString()`; always wrap responses in try-catch.
- `services/aiProviderService.ts` — xAI Grok (OpenAI-compatible), Anthropic Claude (native Messages API), Ollama (OpenAI-compatible at `settings.ollamaEndpoint`).
- `services/secureApiKeyService.ts` — per-provider keys stored AES-256-GCM-encrypted in a dedicated IndexedDB **KeyVault** with SHA-256 integrity verification. **Never** localStorage, never `.env`, never build-time injection. Key format validation: Gemini=`AIza*`, xAI=`xai-*`, Anthropic=`sk-ant-*`. Ollama needs only an endpoint URL. API: `setProviderKey / getProviderKey / hasProviderKey / clearProviderKey`.

### Storage & Security
- `services/dbService.ts` — IndexedDB for analyses, chats, satires, app state, blobs. Gzip (Compression Streams) + AES-GCM encryption.
- Production CSP is injected at build time by the `cspPlugin` in `vite.config.ts` (dev is unrestricted). When adding a new external API host, also add it to `connect-src` there.
- Mandatory age-gate (16+) and privacy-policy consent in `OnboardingTour.tsx` — do not bypass.
- AI responses must surface a bilingual disclaimer (`AIDisclaimer` in `components/ui/Common.tsx`).

### Service Worker / PWA
- `sw.js`: Images = Cache-First (120 entries, 60-day TTL); Fonts = Cache-First (1 year); JS/CSS = Stale-While-Revalidate; API = Network-First.
- Bump `CACHE_SUFFIX` in `sw.js` to force cache purge on deploy.
- Registration + update banner in `Layout.tsx` via `postMessage({ type: 'SKIP_WAITING' })`.

### Build Config
- `vite.config.ts` uses a **dynamic `base`** derived from the directory name for GitHub Pages — preserve this.
- Manual chunks: `vendor-react`, `vendor-ai`, `vendor-charts`, `vendor-icons`, `vendor-pdf`.
- TypeScript excludes `vitest.config.ts` and `vitest.setup.ts` via `tsconfig.json`.

## Conventions

### Adding a new page
1. Lazy-import + add a route in `App.tsx`.
2. Add a `NavItem` (icon, path, i18n key) in `Layout.tsx`.
3. Add EN/DE strings to `utils/translations.ts` (cyber-terminal tone — match the existing voice).
4. Use primitives from `components/ui/Common.tsx` (`PageHeader`, `PageFrame`, `Button`, `Card`, `Badge`, `Skeleton`, `AIDisclaimer`).

### Performance
- `React.memo` decorative backgrounds; `useMemo` for expensive selectors.
- Pause off-screen canvas animations via `IntersectionObserver` (`hooks/useIntersectionObserver`).
- Respect `prefers-reduced-motion`. Chat log uses `<div role="log" aria-live="polite">`.

## CI/CD
GitHub Actions: lint → typecheck (warn-only) → tests → build (with CSP injection) → Lighthouse → deploy to GitHub Pages on `main`. Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`).

## graphify
Project knowledge graph at `graphify-out/`. Before answering architecture questions, prefer `graphify-out/GRAPH_REPORT.md` and `graphify-out/wiki/index.md` (if present), or `graphify query "..."` / `graphify path "A" "B"` over grep for cross-module questions. After modifying code, run `graphify update .` to keep the graph current. Do not commit `graphify-out/cache/`.
