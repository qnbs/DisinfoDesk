# Graph Report - DisinfoDesk  (2026-12-02)

## Corpus Check
- 403 files · ~299,698 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 25 file(s) not represented in the graph (top: .mdc 13, (none) 5, .conf 2)

## Summary
- 3038 nodes · 6626 edges · 185 communities (173 shown, 12 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 157 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `31ef3f31`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- secureApiKeyService.ts
- App.tsx
- cn
- sourceAttribution.ts
- package.json
- web/types.ts
- lucide-react
- @playwright/test
- aiOrchestrationService.ts
- shareSchema.ts
- DisinfoDesk — Full-Scale Deep Audit & Master-Plan
- aiProviderService.ts
- Dashboard.tsx
- FactCheckWizard.tsx
- web/types.ts
- Button
- retention
- chromeBuiltInService.ts
- pnpm-workspace.yaml
- with
- tauri.conf.json
- aiValidationSchemas.ts
- DatabaseManager.tsx
- geminiService.ts
- cryptoGuard.ts
- DatabaseServiceCore
- MediaCulture.tsx
- compilerOptions
- updates
- enriched.ts
- DatabaseService
- Migration: npm → pnpm v11 — DisinfoDesk
- index.tsx
- with
- scripts
- PRD - DisinfoDesk
- aiModels.ts
- prompts.ts
- DisinfoDesk System Audit Report
- dependencies
- databaseService.ts
- useMediaAnalysis.test.ts
- vite.config.ts
- localData.ts
- store.ts
- Layout.test.tsx
- TheoryEditor.tsx
- Language
- DisinfoDesk Dataset Style Guide
- init.ts
- healthcheck
- attributes
- attributes
- system.ts
- Language
- DisinfoDesk — System Audit 2026-06-02
- TheoryDetail.test.tsx
- Major Upgrade Preparation — 2026-05
- attributes
- desktop-checks.mjs
- SatireGenerator.tsx
- @reduxjs/toolkit
- ref_node_path
- security.test.ts
- with
- audit-content.mjs
- Help.tsx
- Layout.tsx
- MediaDetail.tsx
- SharedView.test.tsx
- @reduxjs/toolkit
- [Unreleased]
- CONTRIBUTING.md
- DisinfoDesk Release Checklist (Executable)
- with
- steps
- What is DisinfoDesk?
- INDEX.md
- AuthorLibrary.tsx
- OnboardingTour.test.tsx
- Category
- aiCostService.ts
- databaseServiceCore.ts
- DebunkChat.tsx
- 2.1.0-rc.2.md
- CLAUDE.md
- CategoryEn
- Graphify, codegraph and MCP: setup, configuration and operation
- RELEASE_TEMPLATE.md
- satireSlice.ts
- inventedValues.test.tsx
- TheoryList.tsx
- DangerLevel
- vitest
- ci-cd.yml
- graphify-graph.yml
- rust-notices.mjs
- Architecture (big picture)
- helpers.test.ts
- 2.1.0-rc.1.md
- DisinfoDesk Delivery Instructions
- Was ist DisinfoDesk?
- News
- readItem
- AppUpdate
- models.ts
- ui.ts
- e2e.yml
- version
- DebunkChat.tsx
- pwa.test.ts
- Theory
- DangerousNarratives.test.tsx
- virality.worker.ts
- 19. Fazit
- steps
- steps
- draft
- check-bundle.mjs
- localData.test.ts
- ToastContext.tsx
- vendorChunks.ts
- vitest.setup.ts
- on
- i18next migration
- concurrency
- Object Stores
- deploy
- ref_node_fs
- Security Policy
- react
- changelog.test.ts
- IndexedDB Architecture & Optimization Guide
- DisinfoDesk — System Audit 2026-12-01
- Copilot Instructions for DisinfoDesk
- build
- include
- env
- uiSlice.ts
- Code of Conduct
- Ergebnis: ✅ SICHER
- Ergebnis: ✅ HOCHOPTIMIERT
- Ergebnis: ✅ UMFASSEND
- permissions
- jobs
- migrate-use-translation.mjs
- Migration Guide
- simulationSlice.ts
- Performance Optimization
- Common Issues
- Ergebnis: ✅ MODULARE STRUKTUR
- Ergebnis: ✅ PRODUCTION-READY
- Ergebnis: ✅ BEST PRACTICES
- contact_links
- ci
- docker
- docker-smoke
- desktop-webdriver.mjs
- records.ts
- schemas.ts
- Monitoring & Diagnostics
- Ergebnis: ✅ VOLLSTÄNDIG BILINGUAL
- Ergebnis: ✅ GRUNDLAGEN VORHANDEN
- Ergebnis: ✅ SOLIDE ARCHITEKTUR
- vite-env.d.ts
- Content Schema — DisinfoDesk
- Best Practices
- Caching Strategy
- TTL Management
- Security & Encryption
- 17. Empfohlene Wartung
- runtime
- pages-retention.sh
- check
- graphify
- Performance Benchmarks
- .cursor/README.md
- graphify-mcp.sh
- {
  useAnalyzeTheoryQuery,
  useGenerateImageMutation,
  useGenerateSatireMutation,
}
- disinfodesk
- graphify

## God Nodes (most connected - your core abstractions)
1. `vitest` - 98 edges
2. `react` - 73 edges
3. `Button` - 62 edges
4. `react-i18next` - 55 edges
5. `useAppSelector` - 50 edges
6. `Card` - 47 edges
7. `lucide-react` - 45 edges
8. `useLanguage()` - 44 edges
9. `Language` - 43 edges
10. `cn()` - 39 edges

## Surprising Connections (you probably didn't know these)
- `Reference docs` --references--> `ConsentGuard()`  [INFERRED]
  CLAUDE.md → apps/web/components/ConsentGuard.tsx
- `Kritische Dateien (Änderungs-Hotspots)` --references--> `sanitizeAIOutput()`  [INFERRED]
  docs/SYSTEM_AUDIT_2026-05-07.md → apps/web/services/aiGuardService.ts
- `State management` --references--> `useAppDispatch()`  [INFERRED]
  CLAUDE.md → apps/web/store/hooks.ts
- `Redux Persist Partitions` --references--> `useAppDispatch()`  [INFERRED]
  .github/copilot-instructions.md → apps/web/store/hooks.ts
- `Struktur` --references--> `Category`  [INFERRED]
  docs/CONTENT_AUDIT.md → apps/web/types/models.ts

## Import Cycles
- None detected.

## Communities (185 total, 12 thin omitted)

### Community 0 - "secureApiKeyService.ts"
Cohesion: 0.06
Nodes (35): KeyDatabase, commit(), findMaterial(), importKey(), isCryptoKey(), isMaterial(), isSameKey(), isStale() (+27 more)

### Community 1 - "App.tsx"
Cohesion: 0.10
Nodes (30): App(), GlobalEffects(), router, TheoryDetail, ViralAnalysis, describe(), RouteError(), SettingsPageContext (+22 more)

### Community 2 - "cn"
Cohesion: 0.09
Nodes (37): cn(), CyberDivider, EmptyStateProps, ErrorFallback(), LoadingContainer, LoadingContainerProps, Skeleton, SkeletonGroup (+29 more)

### Community 3 - "sourceAttribution.ts"
Cohesion: 0.06
Nodes (48): ReferenceItem, addFooter(), addHeader(), ChatMessage, COLORS, ensureSpace(), exportChatPDF(), exportFactCheckPDF() (+40 more)

### Community 4 - "package.json"
Cohesion: 0.05
Nodes (51): description, devDependencies, @axe-core/playwright@^4.11.3, esbuild@^0.28.2, eslint@^10.4.1, fake-indexeddb@^6.2.8, @fontsource-variable/fira-code@^5.3.0, @fontsource-variable/inter@^5.3.0 (+43 more)

### Community 5 - "web/types.ts"
Cohesion: 0.14
Nodes (22): useTheoryEditorLogic(), FilterHUD, ESOTERIC_THEORIES_DE, ESOTERIC_THEORIES_EN, GEOPOLITICS_THEORIES_DE, GEOPOLITICS_THEORIES_EN, HISTORICAL_THEORIES_DE, HISTORICAL_THEORIES_EN (+14 more)

### Community 6 - "lucide-react"
Cohesion: 0.14
Nodes (21): AuthorDetail, DangerousNarratives, PrivacyPolicy, AuthorDetail(), AuthorDetailContext, DetailContent(), DetailHeader(), useAuthorDetail() (+13 more)

### Community 7 - "@playwright/test"
Cohesion: 0.07
Nodes (24): Changelog, Cursor Cloud specific instructions, Non-obvious gotchas, Optional (out of default cloud scope), Product scope, Services (what to run), Standard verification commands, Toolchain (+16 more)

### Community 8 - "aiOrchestrationService.ts"
Cohesion: 0.10
Nodes (38): TheoryAnalysis, checkRateLimit(), analyzeTheoryRouted(), analyzeTheoryViaProviders(), enhanceTheoryContentRouted(), gemini(), generateSatireRouted(), generateTheoryImageRouted() (+30 more)

### Community 9 - "shareSchema.ts"
Cohesion: 0.11
Nodes (32): SharedView, CatalogEntry(), ForeignText(), Heading(), HomeLink(), InvalidLink(), SharedView(), content (+24 more)

### Community 10 - "DisinfoDesk — Full-Scale Deep Audit & Master-Plan"
Cohesion: 0.06
Nodes (29): ErrorBoundary, 10. Vollständiger Umsetzungs-Masterplan (sequentiell, Low-End-tauglich), 11. Zusätzliche Empfehlungen & Nice-to-Haves (nach P2), 1. Executive Summary, 2. Aktueller Repo- & App-Status, 3. Deep Architecture & Tech-Stack Review, 4.1 [P0] Age-Gate / Privacy-Consent ist **nicht erzwungen**, 4.2 [P0] CSP `style-src 'unsafe-inline'` (+21 more)

### Community 11 - "aiProviderService.ts"
Cohesion: 0.12
Nodes (28): anthropicHeaders(), asPrompt(), callChrome(), CallConfig, ConnectionResult, Credentials, HttpProvider, KEY_OWNER (+20 more)

### Community 12 - "Dashboard.tsx"
Cohesion: 0.28
Nodes (12): Dashboard, Content(), Dashboard(), Recent(), RecentItem, Section(), Start(), TASKS (+4 more)

### Community 13 - "FactCheckWizard.tsx"
Cohesion: 0.08
Nodes (41): FactCheckWizard, MyAnalyses, AnalysisStep(), ExportStep(), FactCheckWizard(), InputStep(), ProgressBar(), useWizard() (+33 more)

### Community 14 - "web/types.ts"
Cohesion: 0.16
Nodes (10): DECEASED_AUTHORS, UNREVIEWED_AUTHORS, SeedAuthor, adapterSelectors, authorsAdapter, authorsSlice, AuthorsState, initialState (+2 more)

### Community 16 - "Button"
Cohesion: 0.13
Nodes (35): ErrorBoundaryProps, ErrorBoundaryState, EvidenceParts(), Claims(), EvidenceSummary(), Origin(), retrievalText(), useMediaDetailLogic() (+27 more)

### Community 17 - "retention"
Cohesion: 0.06
Nodes (33): concurrency, cancel-in-progress, group, default, description, type, DRY_RUN, GH_TOKEN (+25 more)

### Community 18 - "chromeBuiltInService.ts"
Cohesion: 0.09
Nodes (24): ChromeBuiltInPanel(), ChromeBuiltInPanelProps, availabilityOptions(), ChromeBuiltInCapabilities, ChromeDownloadProgress, ChromeModelId, createChromeSession(), getLanguageModel() (+16 more)

### Community 19 - "pnpm-workspace.yaml"
Cohesion: 0.06
Nodes (32): allowBuilds, core-js, esbuild, @google/genai, protobufjs, sharp, @swc/core, react (+24 more)

### Community 20 - "with"
Cohesion: 0.06
Nodes (31): concurrency, cancel-in-progress, group, jobs, rust-smoke, name, on, pull_request (+23 more)

### Community 21 - "tauri.conf.json"
Cohesion: 0.06
Nodes (31): app, security, windows, bundleMediaFramework, build, beforeBuildCommand, beforeDevCommand, devUrl (+23 more)

### Community 22 - "aiValidationSchemas.ts"
Cohesion: 0.07
Nodes (42): EXFIL_PATTERNS, INJECTION_PATTERNS, PromptGuardResult, PURIFY_CONFIG, sanitizeAIOutput(), sanitizeToPlainText(), callHttp(), ChatResponseSchema (+34 more)

### Community 23 - "DatabaseManager.tsx"
Cohesion: 0.25
Nodes (13): DatabaseManager, DataBankSelector(), DatabaseManager(), DatabaseRecord, DeepInspector(), HoloGrid(), ScrambleText(), Tab (+5 more)

### Community 24 - "geminiService.ts"
Cohesion: 0.10
Nodes (40): guardPromptInput(), guardMessage(), validateChatResponse(), validateEnhanceText(), validateMediaAnalysis(), historyToMessages(), isChromeModelId(), resetChatSessionsForProvider() (+32 more)

### Community 25 - "cryptoGuard.ts"
Cohesion: 0.16
Nodes (11): compressData(), decompressData(), CRYPTO_ALGO, CryptoGuard, deleteLegacyKey(), masterKeySlot, StoredEncryptedData, items (+3 more)

### Community 26 - "DatabaseServiceCore"
Cohesion: 0.19
Nodes (6): DatabaseServiceCore, requestResult(), BatchOperation, StoreName, Query Performance, **timestamp** (Single-Field Index)

### Community 27 - "MediaCulture.tsx"
Cohesion: 0.13
Nodes (24): MediaCulture, ChartSuspense(), MediaBarPoint, MediaScatterPoint, BrainIcon(), ContentSwitcher(), DatabaseIcon(), FilterChip() (+16 more)

### Community 28 - "compilerOptions"
Cohesion: 0.07
Nodes (26): compilerOptions, allowJs, exactOptionalPropertyTypes, experimentalDecorators, forceConsistentCasingInFileNames, isolatedModules, jsx, lib (+18 more)

### Community 29 - "updates"
Cohesion: 0.06
Nodes (30): patterns, prefix, prefix-development, default-days, dependency-type, update-types, actions, development (+22 more)

### Community 30 - "enriched.ts"
Cohesion: 0.15
Nodes (14): AUTHORS_DATA, THEORIES_EN_FULL, THEORIES_DE, THEORIES_EN, MEDIA_ITEMS, RAW_MEDIA_ITEMS, item, ArtConfig (+6 more)

### Community 31 - "DatabaseService"
Cohesion: 0.09
Nodes (7): DatabaseService, MockBroadcastChannel, newSession(), services, **expiresAt** (TTL Index), Primary Indexes, **timestamp_id** (Compound Index)

### Community 32 - "Migration: npm → pnpm v11 — DisinfoDesk"
Cohesion: 0.07
Nodes (27): 0. Vertragliche Festlegungen (aus Phase 2), 1. Pre-Flight: Sicherheits- und Operativ-Checkliste (manuell, vor Phase 4), 2. Bestehende npm-Surface (Inventur), 3. Phasen-Aufbau (5 Schritte), 4. Phase-4 Execution Protocol, 4a) [`package.json`](../../package.json) Scripts, 4b) [`src-tauri/tauri.conf.json`](../../src-tauri/tauri.conf.json) Z. 9–10, 4c) [`playwright.config.ts`](../../playwright.config.ts) Z. 26 (+19 more)

### Community 33 - "index.tsx"
Cohesion: 0.18
Nodes (8): root, rootElement, appUpdate, startServiceWorker(), UpdateState, persistor, store, isFramed()

### Community 34 - "with"
Cohesion: 0.08
Nodes (25): with, artifact_name, budgetPath, cache, cache-from, cache-to, configPath, context (+17 more)

### Community 35 - "scripts"
Cohesion: 0.08
Nodes (25): scripts, build, build:analyze, build:desktop, build:root, check:bundle, check:offline, deps:outdated (+17 more)

### Community 36 - "PRD - DisinfoDesk"
Cohesion: 0.08
Nodes (25): 10. Architekturrahmen (High-Level), 11. Erfolgsmessung (KPIs), 12. Risiken und Gegenmassnahmen, 13. Release- und Qualitaetskriterien, 14. Abhaengigkeiten, 15. Change Management, 1. Produktuebersicht, 2. Vision (+17 more)

### Community 37 - "aiModels.ts"
Cohesion: 0.05
Nodes (66): Settings, EffortPicker(), EffortPickerProps, LEVELS, ModelCard(), ModelCardProps, ModelNote(), ModelPicker() (+58 more)

### Community 38 - "prompts.ts"
Cohesion: 0.19
Nodes (17): promptLangLabel(), wrapUserContent(), chatInstruction(), Draft, EnhanceMode, enhancePrompt(), imagePrompt(), liveInstruction() (+9 more)

### Community 39 - "DisinfoDesk System Audit Report"
Cohesion: 0.08
Nodes (24): 14. Bekannte Limitationen & TODOs, 15. Sicherheits-Checkliste, 16. Performance-Budget, 18. Deployment-Checklist (Final), 19. Fazit, 1. Code-Statistiken, 2. TypeScript-Validierung, 3. ESLint-Analyse (+16 more)

### Community 40 - "dependencies"
Cohesion: 0.08
Nodes (25): dependencies, dompurify@^3.5.0, @google/genai@^2.7.0, html2canvas@^1.4.1, i18next@^26.7.2, jspdf@^4.2.1, lucide-react@^1.17.0, react@^19.2.6 (+17 more)

### Community 41 - "databaseService.ts"
Cohesion: 0.17
Nodes (14): AnalysisItem, DBSchema, PerformanceMetrics, QueryOptions, StorageStats, MediaType, FONT_SIZES, FontSize (+6 more)

### Community 42 - "useMediaAnalysis.test.ts"
Cohesion: 0.29
Nodes (7): Result, Settings, useMediaAnalysis(), { analyze }, pending, start(), MediaAnalysisResponse

### Community 43 - "vite.config.ts"
Cohesion: 0.22
Nodes (6): BuildTarget, BuildTargetName, PAGES_MODES, resolveBuildTarget(), TARGETS, buildContentSecurityPolicy()

### Community 44 - "localData.ts"
Cohesion: 0.17
Nodes (17): CACHED_MODELS, LAST_SEEN_VERSION_KEY, LIFETIME_COST_KEY, RENAMED_ITEMS, SESSION_COST_KEY, SHARED_CACHES, SHARED_ERROR_LOG, STORAGE_PREFIX (+9 more)

### Community 45 - "store.ts"
Cohesion: 0.18
Nodes (11): appReducer, migrateOpts, rootPersistConfig, rootReducer(), satireMigrations, satirePersistConfig, settingsMigrations, theoriesMigrations (+3 more)

### Community 46 - "Layout.test.tsx"
Cohesion: 0.20
Nodes (6): connect(), makeStore(), open(), Page(), PAGES, TEXTS

### Community 47 - "TheoryEditor.tsx"
Cohesion: 0.21
Nodes (18): TheoryEditor, CoverArtTerminal(), CrossLinkPanel(), EditorHeader(), MainInfoForm(), MetadataPanel(), TheoryEditor(), TheoryEditorContext (+10 more)

### Community 48 - "Language"
Cohesion: 0.23
Nodes (11): translate(), TranslateOptions, getChatErrorMessage(), buildChatFinalizePayload(), ChatFinalizePayload, ChatVerdict, parseChatVerdict(), resolveStreamResponseOnError() (+3 more)

### Community 49 - "DisinfoDesk Dataset Style Guide"
Cohesion: 0.11
Nodes (17): DisinfoDesk Dataset Style Guide, How to apply, Reporting violations, Rule 1 — Describe, don't diagnose, Rule 2 — Persistence is data, not pathology, Rule 3 — Cite, don't editorialize, Rule 4 — Equivalent register EN/DE, Rule 5 — Quote rather than paraphrase hostile claims (+9 more)

### Community 50 - "init.ts"
Cohesion: 0.19
Nodes (12): buildI18nResources(), buildLanguageResources(), i18nNamespaces, LocaleBundle, TranslationNamespace, deModules, enModules, JsonModule (+4 more)

### Community 51 - "healthcheck"
Cohesion: 0.11
Nodes (18): build, deploy, healthcheck, ports, restart, context, dockerfile, resources (+10 more)

### Community 52 - "attributes"
Cohesion: 0.11
Nodes (18): description, label, options, placeholder, render, value, body, attributes (+10 more)

### Community 53 - "attributes"
Cohesion: 0.11
Nodes (18): description, label, options, placeholder, render, value, body, attributes (+10 more)

### Community 54 - "system.ts"
Cohesion: 0.18
Nodes (12): APP_CONFIG, DEFAULT_SETTINGS, migrateSettingsV5ToV6(), NO_BACKUP_LOG_ID, NO_INCOGNITO_LOG_ID, notes(), consumers, files (+4 more)

### Community 55 - "Language"
Cohesion: 0.31
Nodes (10): LanguageContextType, SettingsContextType, SettingsV3, SettingsV5, initialState, settingsSlice, SettingsState, Language (+2 more)

### Community 56 - "DisinfoDesk — System Audit 2026-06-02"
Cohesion: 0.12
Nodes (18): useDomainTranslation(), Agent-Workspace, Architektur & Daten, Audits & Status, Copilot (GitHub), DisinfoDesk — Dokumentationsindex, Mitwirkung & Release, Completed (merged #52–#77) (+10 more)

### Community 57 - "TheoryDetail.test.tsx"
Cohesion: 0.12
Nodes (7): getAll, show(), common, detailOf(), makeStore(), TEXTS, theoryOf()

### Community 58 - "Major Upgrade Preparation — 2026-05"
Cohesion: 0.11
Nodes (18): Aktueller Stand (nach Housekeeping), Architektur-Risiko-Hotspots im Repo, Empfohlene Upgrade-Wellen (optimal für Review + Rollback), Hohe Relevanz / Höheres Risiko, Major Upgrade Preparation — 2026-05, Mittlere Relevanz / Mittleres Risiko, Offene Major-Kandidaten (aus `pnpm outdated --long`), Operatives Protokoll für jede Welle (+10 more)

### Community 59 - "attributes"
Cohesion: 0.11
Nodes (17): description, label, options, placeholder, value, body, attributes, id (+9 more)

### Community 60 - "desktop-checks.mjs"
Cohesion: 0.24
Nodes (18): withApp(), assert(), attempt(), checkFirstStart(), checkRestart(), checkRoutes(), completeOnboarding(), entryAssets() (+10 more)

### Community 61 - "SatireGenerator.tsx"
Cohesion: 0.25
Nodes (16): SatireGenerator, ClassifiedArtifact(), ConfigDeck(), DarkNetArtifact(), EntropyCanvas(), FabricationTerminal(), ModuleSelector(), ParanoiaSlider() (+8 more)

### Community 62 - "@reduxjs/toolkit"
Cohesion: 0.07
Nodes (22): RejectedAction, rtkQueryErrorLogger(), open(), { showToast, getAll, getStorageStats }, createTestStore(), Wrapper(), detail, store (+14 more)

### Community 63 - "ref_node_path"
Cohesion: 0.14
Nodes (6): FILES, script, Deployment, script, pngHeader(), read()

### Community 64 - "security.test.ts"
Cohesion: 0.19
Nodes (10): escapeHtml(), generateNonce(), hashString(), isAllowedOrigin(), isSecureContext(), isValidApiKey(), isValidUrl(), RateLimiter (+2 more)

### Community 65 - "with"
Cohesion: 0.12
Nodes (17): with, file, format, if-no-files-found, merge-multiple, name, node-version, output-file (+9 more)

### Community 66 - "audit-content.mjs"
Cohesion: 0.22
Nodes (15): auditPath, buildAutoSection(), countAuthors(), countMedia(), dataDir, __dirname, extractEntryBlocks(), fmtTable() (+7 more)

### Community 67 - "Help.tsx"
Cohesion: 0.11
Nodes (28): Help, ContentSwitcher(), DangerMatrixView(), DocumentationView(), FAQView(), GlossaryView(), GuideView(), Help() (+20 more)

### Community 68 - "Layout.tsx"
Cohesion: 0.20
Nodes (16): isSearchShortcut(), Menu, subscribeToConnection(), useInstallPrompt(), useMenu(), useOnline(), useSearchShortcut(), Layout() (+8 more)

### Community 69 - "MediaDetail.tsx"
Cohesion: 0.17
Nodes (21): MediaDetail, COMPLEXITY_COLORS, FactCheckNotes(), MediaDetail(), MediaDetailAnalysis(), MediaDetailConnections(), MediaDetailContext, MediaDetailContextType (+13 more)

### Community 70 - "SharedView.test.tsx"
Cohesion: 0.20
Nodes (8): copyShareLink(), copyWithSelection(), { showToast, copyShareLink }, store, forged, goTo(), open(), store

### Community 71 - "@reduxjs/toolkit"
Cohesion: 0.15
Nodes (7): THEORIES_DE_FULL, addAppListener, AppStartListening, listenerMiddleware, startAppListening, theoriesAdapter, AppDispatch

### Community 72 - "[Unreleased]"
Cohesion: 0.12
Nodes (17): [2.0.0] - 2026-05-08, [2.0.2] - 2026-05-08, [2.1.0-rc.2] - 2026-12-02, Added, Added, Before 2.0.0, Changed, Changed (+9 more)

### Community 73 - "CONTRIBUTING.md"
Cohesion: 0.12
Nodes (15): 10. AI / Cursor / Graphify (optional), 11. Pull requests, 12. Release checklist, 13. Beiträge (Deutsch), 1. Ground rules, 2. Environment & toolchain, 3. Daily workflow, 4. TypeScript (`tsconfig.json`) (+7 more)

### Community 74 - "DisinfoDesk Release Checklist (Executable)"
Cohesion: 0.13
Nodes (15): DisinfoDesk Release Checklist (Executable), Freigabeentscheidung, Gate 0 - Scope und PRD-Fit, Gate 1 - Security und Datenintegritaet (hartes Gate), Gate 2 - Korrektheit und Determinismus (hartes Gate), Gate 3 - Architektur und Wartbarkeit, Gate 4 - UX, Accessibility und Produktqualitaet, Gate 5 - Performance und Stabilitaet (+7 more)

### Community 75 - "with"
Cohesion: 0.12
Nodes (16): runs-on, steps, timeout-minutes, jobs, e2e, if, name, run (+8 more)

### Community 76 - "steps"
Cohesion: 0.12
Nodes (16): name, runs-on, steps, timeout-minutes, jobs, graphify, if, name (+8 more)

### Community 77 - "What is DisinfoDesk?"
Cohesion: 0.13
Nodes (15): AI Provider Setup, Build Optimizations, Commands, Contributing, Deployment, Documentation & AI workspace, Features, License (+7 more)

### Community 78 - "INDEX.md"
Cohesion: 0.18
Nodes (5): concurrency, cancel-in-progress, group, name, 🇬🇧 English

### Community 79 - "AuthorLibrary.tsx"
Cohesion: 0.23
Nodes (15): AuthorLibrary, AuthorLibrary(), AuthorLibraryContext, AuthorLibraryProvider(), CategoryKey, HolographicCard, LibraryContent(), LibraryHeader (+7 more)

### Community 80 - "OnboardingTour.test.tsx"
Cohesion: 0.24
Nodes (7): ConsentGuard(), PRIVACY_POLICY_VERSION, makeStore(), open(), TEXTS, hasValidPrivacyConsent(), isConsentGateOpen()

### Community 81 - "Category"
Cohesion: 0.29
Nodes (7): Category, ESOTERIC, GEOPOLITICS, HEALTH, HISTORICAL, MODERN_MYTHS, PSEUDOSCIENCE

### Community 82 - "aiCostService.ts"
Cohesion: 0.15
Nodes (21): buckets, calculateCost(), checkBudget(), CostEntry, CostSummary, estimateTokens(), FREE_PROVIDERS, getCostSummary() (+13 more)

### Community 83 - "databaseServiceCore.ts"
Cohesion: 0.22
Nodes (11): BATCH_DELAY, BATCH_MAX_SIZE, BROADCAST_CHANNEL, CACHE_MAX_SIZE, CACHE_TTL, DB_NAME, DB_VERSION, QUOTA_WARNING_THRESHOLD (+3 more)

### Community 84 - "DebunkChat.tsx"
Cohesion: 0.08
Nodes (8): initialState, RootStateSubset, selectAllTheories, selectFilteredTheories, selectTagStats, theoriesSlice, TheoriesState, SortOption

### Community 85 - "2.1.0-rc.2.md"
Cohesion: 0.17
Nodes (11): Also new, Behoben, Bekannte Einschränkungen, Deutsch, Fixed, Known limitations, Packages, Scientific integrity (+3 more)

### Community 86 - "CLAUDE.md"
Cohesion: 0.22
Nodes (8): Adding a new page, CI/CD, Commands, Critical guardrails, Graphify (knowledge graph), Reference docs, Repository layout, Testing notes

### Community 87 - "CategoryEn"
Cohesion: 0.20
Nodes (9): CATEGORY_COLORS, VIZ_COLORS, CategoryEn, ESOTERIC, GEOPOLITICS, HEALTH, HISTORICAL, MODERN_MYTHS (+1 more)

### Community 88 - "Graphify, codegraph and MCP: setup, configuration and operation"
Cohesion: 0.12
Nodes (17): 10. Related files and rules, 11. Product and delivery documents, 12. codegraph (local symbol index), 1. Purpose, 2. Requirements, 3. Build or update the graph locally, 4. The Python package `mcp` (required for MCP), 5.1 Cursor (+9 more)

### Community 89 - "RELEASE_TEMPLATE.md"
Cohesion: 0.13
Nodes (14): Breaking Changes, Build / CI, Contributors, Data, Desktop Builds, Full Changelog, Highlights, Known Limitations (+6 more)

### Community 90 - "satireSlice.ts"
Cohesion: 0.24
Nodes (6): generateAndSaveSatire, initialState, satireSlice, SatireState, RootState, SatireResponse

### Community 91 - "inventedValues.test.tsx"
Cohesion: 0.14
Nodes (8): MOBILE_PAGES, NAV_GROUPS, Page, SidebarProps, APP_VERSION, RANDOM_CALLS, sources, version

### Community 92 - "TheoryList.tsx"
Cohesion: 0.28
Nodes (14): TheoryList, ArchiveGridCard, ArchiveListRow, ArchiveTerminalRow, DataTelemetryRibbon, HeaderSection, TheoryImage, TheoryList() (+6 more)

### Community 93 - "DangerLevel"
Cohesion: 0.20
Nodes (10): DangerLevel, EXTREME, HIGH, LOW, MEDIUM, Beispiel-Eintrag (v2), Bestehende Felder (v1, unverändert), Neue Felder (v2, optional) (+2 more)

### Community 94 - "vitest"
Cohesion: 0.10
Nodes (12): FramedNotice(), LinkedAuthors(), sources, onComplete, open(), store, update, modules (+4 more)

### Community 95 - "ci-cd.yml"
Cohesion: 0.14
Nodes (13): concurrency, cancel-in-progress, group, env, CI, NODE_VERSION, name, on (+5 more)

### Community 96 - "graphify-graph.yml"
Cohesion: 0.13
Nodes (13): concurrency, cancel-in-progress, group, upload_artifact, name, on, workflow_dispatch, permissions (+5 more)

### Community 97 - "rust-notices.mjs"
Cohesion: 0.19
Nodes (12): crates, isMacro(), licenseTexts(), linkedCrates(), metadata, output, render(), root (+4 more)

### Community 98 - "Architecture (big picture)"
Cohesion: 0.22
Nodes (9): cspPlugin(), Architecture (big picture), Key management & secrets, Path alias, Service Worker / PWA, State management, Storage, Vendor chunking (+1 more)

### Community 99 - "helpers.test.ts"
Cohesion: 0.29
Nodes (11): debounce(), deepClone(), formatBytes(), formatRelativeTime(), generateId(), isPlainObject(), omit(), pick() (+3 more)

### Community 100 - "2.1.0-rc.1.md"
Cohesion: 0.15
Nodes (12): Behoben, Bekannte Einschränkungen, Deutsch, Entfernt, weil es nicht stimmte, Fixed, Known limitations, Licenses, Lizenzen (+4 more)

### Community 101 - "DisinfoDesk Delivery Instructions"
Cohesion: 0.15
Nodes (13): 10. Dokumentationspflicht, 11. MCP und Graphify (Cursor / Agents), 12. Kommunikationsstil fuer Umsetzungen, 1. Zweck dieses Dokuments, 2. Prioritaetsreihenfolge bei Konflikten, 3. Arbeitsmodus (Implementierung), 4. Security- und Secret-Policy, 5. Architektur- und Code-Regeln (+5 more)

### Community 102 - "Was ist DisinfoDesk?"
Cohesion: 0.15
Nodes (13): Befehle, Build & Bereitstellung, 🇩🇪 Deutsch, Dokumentation & KI-Workspace, Funktionen, KI-Anbieter einrichten, Lizenz, Mitwirken (+5 more)

### Community 103 - "News"
Cohesion: 0.36
Nodes (5): News(), readLegacyKey(), readItem(), removeItem(), writeItem()

### Community 104 - "readItem"
Cohesion: 0.13
Nodes (12): Agreement(), LanguageChoice(), LANGUAGES, OnboardingTour(), PrivacySummary(), Step, StepButtons(), StepButtonsProps (+4 more)

### Community 105 - "AppUpdate"
Cohesion: 0.11
Nodes (6): AppUpdate, Container, offerVersion(), Registration, reload, Worker

### Community 106 - "models.ts"
Cohesion: 0.18
Nodes (10): AnalysisOrigin, BiasMethodology, Difficulty, EvidenceTier, FactCheckVerdict, HarmLevel, PoliticalLean, RelatedTheoryRelation (+2 more)

### Community 107 - "ui.ts"
Cohesion: 0.20
Nodes (9): ISpeechRecognition, IWindow, RadarDataPoint, SatireArchetype, SatireSubject, ScatterDataPoint, SpeechRecognitionErrorEvent, SpeechRecognitionEvent (+1 more)

### Community 108 - "e2e.yml"
Cohesion: 0.17
Nodes (11): concurrency, cancel-in-progress, group, name, on, pull_request, push, permissions (+3 more)

### Community 109 - "version"
Cohesion: 0.17
Nodes (12): jobs, version, web, version, name, outputs, runs-on, timeout-minutes (+4 more)

### Community 110 - "DebunkChat.tsx"
Cohesion: 0.11
Nodes (24): DebunkChat, buildContextBrief(), ChatContext, ChatHeader(), ChatSkeleton(), DebunkChat(), LiveSession, ReactiveCore() (+16 more)

### Community 111 - "pwa.test.ts"
Cohesion: 0.28
Nodes (6): manifest, SHORTCUT_ICONS, workbox, IMAGE_CACHE, sources, web

### Community 112 - "Theory"
Cohesion: 0.31
Nodes (9): EntityState, migrateEntity(), migrateEntityState(), migrateRelatedIdsToRelatedTheories(), migrateV4ToV5(), __testing, TheoriesPersistedV4, baseTheory (+1 more)

### Community 113 - "DangerousNarratives.test.tsx"
Cohesion: 0.32
Nodes (4): LEVELS, makeStore(), Place(), show()

### Community 114 - "virality.worker.ts"
Cohesion: 0.20
Nodes (9): Agent, agents, AgentState, AgentType, params, Particle, particles, render() (+1 more)

### Community 115 - "19. Fazit"
Cohesion: 0.18
Nodes (10): @eslint/js@^10.0.1, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.2, globals@^17.6.0, typescript-eslint@^8.60.0, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh (+2 more)

### Community 116 - "steps"
Cohesion: 0.31
Nodes (11): steps, steps, steps, steps, E2E_BASE_URL, env, id, if (+3 more)

### Community 117 - "steps"
Cohesion: 0.27
Nodes (11): steps, steps, id, if, name, run, shell, uses (+3 more)

### Community 118 - "draft"
Cohesion: 0.18
Nodes (11): if, name, needs, permissions, runs-on, timeout-minutes, draft, permissions (+3 more)

### Community 119 - "check-bundle.mjs"
Cohesion: 0.18
Nodes (8): assets, bytes, chunks, forbidden, html, NOT_AT_START, queue, start

### Community 120 - "localData.test.ts"
Cohesion: 0.25
Nodes (4): { clearAll, destroyKey, destroyKeys }, foreignError, INHERITED, ownError

### Community 121 - "ToastContext.tsx"
Cohesion: 0.36
Nodes (7): ToastContainer(), ToastItem(), ToastMessage, ToastProps, ToastType, ToastContext, ToastContextType

### Community 122 - "vendorChunks.ts"
Cohesion: 0.36
Nodes (8): belongsTo(), CHUNKS, isSharedHelper(), matches(), normalized(), packageOf(), vendorChunkOf(), vendorGroups

### Community 123 - "vitest.setup.ts"
Cohesion: 0.17
Nodes (5): indexedDB, IntersectionObserverMock, ResizeObserverMock, @testing-library/jest-dom@^6.6.0, @testing-library/jest-dom

### Community 124 - "on"
Cohesion: 0.50
Nodes (4): on, push, workflow_dispatch, tags

### Community 125 - "i18next migration"
Cohesion: 0.18
Nodes (10): Bilingual static data, i18next migration, Key styles (both supported), New strings, Non-React code (services), Optional follow-ups, Regenerate JSON from legacy TS (if needed), Runtime (+2 more)

### Community 127 - "Object Stores"
Cohesion: 0.22
Nodes (9): 1. `analyses`, 2. `media_analyses`, 3. `chats`, 4. `satires`, 5. `app_state`, 6. `blob_storage`, Database: `DisinfoDesk_Vault`, Object Stores (+1 more)

### Community 128 - "deploy"
Cohesion: 0.22
Nodes (9): environment, if, name, needs, runs-on, timeout-minutes, name, url (+1 more)

### Community 129 - "ref_node_fs"
Cohesion: 0.25
Nodes (3): FOLDERS, targets, app

### Community 130 - "Security Policy"
Cohesion: 0.22
Nodes (8): Disclosure Policy, In Scope, Known and Accepted Limits, Out of Scope, Recognition, Reporting a Vulnerability, Security Policy, Supported Versions

### Community 131 - "react"
Cohesion: 0.40
Nodes (5): ChangelogBadge, ChangelogEntry, WhatsNewModal(), WhatsNewModalProps, toLocaleTag()

### Community 132 - "changelog.test.ts"
Cohesion: 0.25
Nodes (7): GROUPS, headings, links, released, unreleased, versions, version

### Community 133 - "IndexedDB Architecture & Optimization Guide"
Cohesion: 0.25
Nodes (8): Batch Operations, Index Usage Tracking, IndexedDB Architecture & Optimization Guide, Indexing Strategy, Overview, References, Table of Contents, Write Batching

### Community 134 - "DisinfoDesk — System Audit 2026-12-01"
Cohesion: 0.25
Nodes (8): Baseline, Corrections to earlier records, Decisions of the owner, 2026-12-01, DisinfoDesk — System Audit 2026-12-01, F-24: thematic and temporal balance, Findings, Summary, Work packages

### Community 135 - "Copilot Instructions for DisinfoDesk"
Cohesion: 0.25
Nodes (8): Adding a New Page, Architecture Overview, Build & Test, Copilot Instructions for DisinfoDesk, Critical Boundaries (Non-Negotiable), File Organization (apps/web/), Graphify, Redux Persist Partitions

### Community 136 - "build"
Cohesion: 0.25
Nodes (8): defaults, name, needs, runs-on, timeout-minutes, run, build, shell

### Community 137 - "include"
Cohesion: 0.25
Nodes (8): strategy, bundles, name, runner, target, include, fail-fast, matrix

### Community 138 - "env"
Cohesion: 0.25
Nodes (8): BUNDLES, GH_TOKEN, REF_NAME, REF_TYPE, TAG, TARGET, VERSION, env

### Community 139 - "uiSlice.ts"
Cohesion: 0.29
Nodes (5): initialState, selectChatState, uiSlice, UIState, Message

### Community 140 - "Code of Conduct"
Cohesion: 0.29
Nodes (6): Attribution, Code of Conduct, Enforcement Guidelines, Project-Specific Notes, Reporting, Summary

### Community 141 - "Ergebnis: ✅ SICHER"
Cohesion: 0.29
Nodes (7): 4. Security-Audit (OWASP-Standard), API-Key-Sicherheit, CSP (Content Security Policy), Ergebnis: ✅ SICHER, HTTPS & Secure Context, Rate Limiting, XSS-Schutz

### Community 142 - "Ergebnis: ✅ HOCHOPTIMIERT"
Cohesion: 0.29
Nodes (7): 5. Performance-Analyse, Build-Performance, Code-Splitting (Vite + Manual Chunks), Ergebnis: ✅ HOCHOPTIMIERT, IndexedDB V4 Optimierung, React-Optimierungen, Weitere Optimierungen

### Community 143 - "Ergebnis: ✅ UMFASSEND"
Cohesion: 0.29
Nodes (7): 8. Error-Handling & Resilience, Context-Provider Guards, Ergebnis: ✅ UMFASSEND, Error Boundaries, Rate Limiting, Redux Error Logger, Service-Level Retry

### Community 144 - "permissions"
Cohesion: 0.29
Nodes (7): permissions, permissions, permissions, contents, id-token, packages, pages

### Community 145 - "jobs"
Cohesion: 0.29
Nodes (7): jobs, pages-retention, name, needs, permissions, uses, deployments

### Community 146 - "migrate-use-translation.mjs"
Cohesion: 0.29
Nodes (4): COMPONENTS, NS, ROOT, walk()

### Community 147 - "Migration Guide"
Cohesion: 0.33
Nodes (5): Future Migrations, Migration Guide, Planned v5 Features, v3 → v4 Migration, Version Upgrade Path

### Community 148 - "simulationSlice.ts"
Cohesion: 0.47
Nodes (5): calculateR(), initialState, simulationSlice, SimulationState, SimulationParams

### Community 149 - "Performance Optimization"
Cohesion: 0.33
Nodes (6): 1. LRU Cache (Hot Data Optimization), 2. Batch Operations (Write Throughput Optimization), 3. Streaming Iterators (Memory Efficiency), 4. Compound Index Queries (Query Optimization), 5. Retry Logic (Reliability Optimization), Performance Optimization

### Community 150 - "Common Issues"
Cohesion: 0.33
Nodes (6): 1. **Quota Exceeded Error**, 2. **Slow Queries**, 3. **Cache Thrashing**, 4. **Decryption Failures**, Common Issues, Troubleshooting

### Community 151 - "Ergebnis: ✅ MODULARE STRUKTUR"
Cohesion: 0.33
Nodes (6): 10. Component-Architektur, Advanced UI Components, Complex Components (Canvas-basiert), Ergebnis: ✅ MODULARE STRUKTUR, Pattern: Logic-Hook + Context Provider, Shared UI Components (components/ui/Common.tsx)

### Community 152 - "Ergebnis: ✅ PRODUCTION-READY"
Cohesion: 0.33
Nodes (6): 13. Deployment & PWA, Build-Prozess, Ergebnis: ✅ PRODUCTION-READY, GitHub Pages Deployment, Progressive Web App (PWA), Service Worker (sw.js - Workbox 7)

### Community 153 - "Ergebnis: ✅ BEST PRACTICES"
Cohesion: 0.33
Nodes (6): 6. State Management (Redux Toolkit), Ergebnis: ✅ BEST PRACTICES, Redux-Persist Whitelist, RTK Query (AI API), Store-Konfiguration, Typed Hooks

### Community 154 - "contact_links"
Cohesion: 0.33
Nodes (5): blank_issues_enabled, contact_links, about, name, url

### Community 155 - "ci"
Cohesion: 0.33
Nodes (6): name, outputs, runs-on, timeout-minutes, ci, pages-artifact

### Community 156 - "docker"
Cohesion: 0.33
Nodes (6): if, name, needs, runs-on, timeout-minutes, docker

### Community 157 - "docker-smoke"
Cohesion: 0.33
Nodes (6): if, name, needs, runs-on, timeout-minutes, docker-smoke

### Community 158 - "desktop-webdriver.mjs"
Cohesion: 0.47
Nodes (5): application, call(), driver, screenshot(), withSession()

### Community 159 - "records.ts"
Cohesion: 0.70
Nodes (4): INDEXED_FIELDS, keyOf(), keyPath(), toStoredRecord()

### Community 160 - "schemas.ts"
Cohesion: 0.29
Nodes (6): TheoryImportSchema, TheoryImportT, TheorySchema, TheorySchemaT, zod@^4.6.7, zod

### Community 161 - "Monitoring & Diagnostics"
Cohesion: 0.40
Nodes (5): Debug Mode, Monitoring & Diagnostics, Performance Metrics, Quota Management, Storage Statistics

### Community 162 - "Ergebnis: ✅ VOLLSTÄNDIG BILINGUAL"
Cohesion: 0.40
Nodes (5): 11. Internationalisierung (i18n), Coverage, Ergebnis: ✅ VOLLSTÄNDIG BILINGUAL, Language Context, Translation System

### Community 163 - "Ergebnis: ✅ GRUNDLAGEN VORHANDEN"
Cohesion: 0.40
Nodes (5): 12. Testing & QA, E2E Tests (Playwright), Ergebnis: ✅ GRUNDLAGEN VORHANDEN, Manual Test Checklist (aus README), Unit Tests (Vitest)

### Community 164 - "Ergebnis: ✅ SOLIDE ARCHITEKTUR"
Cohesion: 0.40
Nodes (5): 7. Service-Layer-Integrität, dbService.ts (IndexedDB V4), Ergebnis: ✅ SOLIDE ARCHITEKTUR, pdfExportService.ts & shareService.ts, secureApiKeyService.ts (API Key Storage)

### Community 165 - "vite-env.d.ts"
Cohesion: 0.50
Nodes (3): ImportMeta, ImportMetaEnv, *?worker

### Community 166 - "Content Schema — DisinfoDesk"
Cohesion: 0.50
Nodes (3): Content Schema — DisinfoDesk, Migration v4 → v5, Validierung

### Community 167 - "Best Practices"
Cohesion: 0.50
Nodes (4): Best Practices, Development, Production, Security

### Community 168 - "Caching Strategy"
Cohesion: 0.50
Nodes (4): Cache Invalidation Triggers, Cache Warming, Caching Strategy, Multi-Level Caching

### Community 169 - "TTL Management"
Cohesion: 0.50
Nodes (4): Cleanup Process, Custom TTL, Record Lifecycle, TTL Management

### Community 170 - "Security & Encryption"
Cohesion: 0.50
Nodes (4): Encryption Performance, Encryption Pipeline, Key Management, Security & Encryption

### Community 171 - "17. Empfohlene Wartung"
Cohesion: 0.50
Nodes (4): 17. Empfohlene Wartung, Bei Bedarf, Monatlich, Quartalsmäßig

### Community 172 - "runtime"
Cohesion: 0.50
Nodes (4): devEngines, runtime, name, onFail

### Community 173 - "pages-retention.sh"
Cohesion: 0.83
Nodes (3): latest_state(), list(), pages-retention.sh script

### Community 176 - "Performance Benchmarks"
Cohesion: 0.67
Nodes (3): Memory Usage, Performance Benchmarks, Storage Efficiency

## Knowledge Gaps
- **24 isolated node(s):** `bash`, `bash`, `LOW`, `MEDIUM`, `HIGH` (+19 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1370 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `secureApiKeyService.ts`, `App.tsx`, `sourceAttribution.ts`, `changelog.test.ts`, `web/types.ts`, `package.json`, `aiOrchestrationService.ts`, `shareSchema.ts`, `aiProviderService.ts`, `Dashboard.tsx`, `FactCheckWizard.tsx`, `web/types.ts`, `uiSlice.test.ts`, `chromeBuiltInService.ts`, `aiValidationSchemas.ts`, `geminiService.ts`, `cryptoGuard.ts`, `enriched.ts`, `DatabaseService`, `index.tsx`, `aiModels.ts`, `prompts.ts`, `useMediaAnalysis.test.ts`, `vite.config.ts`, `store.ts`, `Layout.test.tsx`, `Language`, `init.ts`, `system.ts`, `TheoryDetail.test.tsx`, `@reduxjs/toolkit`, `ref_node_path`, `security.test.ts`, `MediaDetail.tsx`, `SharedView.test.tsx`, `@reduxjs/toolkit`, `OnboardingTour.test.tsx`, `aiCostService.ts`, `databaseServiceCore.ts`, `DebunkChat.tsx`, `satireSlice.ts`, `inventedValues.test.tsx`, `helpers.test.ts`, `News`, `readItem`, `AppUpdate`, `pwa.test.ts`, `Theory`, `DangerousNarratives.test.tsx`, `localData.test.ts`, `vendorChunks.ts`, `concurrency`?**
  _High betweenness centrality (0.176) - this node is a cross-community bridge._
- **What connects `bash`, `bash`, `LOW` to the rest of the system?**
  _24 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `secureApiKeyService.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05803571428571429 - nodes in this community are weakly interconnected._
- **Why does `react` connect `MediaCulture.tsx` to `App.tsx`, `cn`, `react`, `package.json`, `lucide-react`, `shareSchema.ts`, `Dashboard.tsx`, `FactCheckWizard.tsx`, `Button`, `chromeBuiltInService.ts`, `DatabaseManager.tsx`, `index.tsx`, `aiModels.ts`, `dependencies`, `useMediaAnalysis.test.ts`, `Layout.test.tsx`, `TheoryEditor.tsx`, `SatireGenerator.tsx`, `@reduxjs/toolkit`, `Help.tsx`, `Layout.tsx`, `MediaDetail.tsx`, `AuthorLibrary.tsx`, `OnboardingTour.test.tsx`, `inventedValues.test.tsx`, `TheoryList.tsx`, `vitest`, `readItem`, `DebunkChat.tsx`, `ToastContext.tsx`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10101010101010101 - nodes in this community are weakly interconnected._
- **Why does `jobs` connect `version` to `build`, `draft`, `INDEX.md`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.08985200845665962 - nodes in this community are weakly interconnected._