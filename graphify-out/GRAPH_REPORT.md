# Graph Report - DisinfoDesk  (2026-12-02)

## Corpus Check
- 399 files · ~296,288 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 26 file(s) not represented in the graph (top: .mdc 13, (none) 6, .conf 2)

## Summary
- 3009 nodes · 6583 edges · 184 communities (172 shown, 12 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 156 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4c4b5e1e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- secureApiKeyService.ts
- App.tsx
- cn
- sourceAttribution.ts
- package.json
- theoryCatalog.ts
- react
- @playwright/test
- aiOrchestrationService.ts
- shareSchema.ts
- DisinfoDesk — Full-Scale Deep Audit & Master-Plan
- aiProviderService.ts
- MyAnalyses.tsx
- FactCheckWizard.tsx
- web/types.ts
- DebunkChat.tsx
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
- analysisResult.ts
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
- settingsSlice.ts
- DisinfoDesk — System Audit 2026-06-02
- sanitizeAIOutput
- Major Upgrade Preparation — 2026-05
- attributes
- desktop-checks.mjs
- SatireGenerator.tsx
- SettingsContext.test.tsx
- ref_node_path
- security.test.ts
- with
- audit-content.mjs
- Badge
- Layout.tsx
- MediaDetail.tsx
- ModelPicker.tsx
- appListeners.ts
- [Unreleased]
- CONTRIBUTING.md
- DisinfoDesk Release Checklist (Executable)
- with
- steps
- What is DisinfoDesk?
- AuthorLibrary.tsx
- OnboardingTour.test.tsx
- Category
- aiCostService.ts
- databaseServiceCore.ts
- theoriesSlice.ts
- chrome-ai.d.ts
- CLAUDE.md
- Manuelle Kommentare zum Audit
- Graphify & MCP — Setup, Konfiguration und Betrieb (DisinfoDesk)
- RELEASE_TEMPLATE.md
- useHelpContent.tsx
- inventedValues.test.tsx
- TheoryList.tsx
- settingsV4.ts
- vitest
- ci-cd.yml
- graphify-graph.yml
- rust-notices.mjs
- theoriesSlice.test.ts
- helpers.test.ts
- 2.1.0-rc.1.md
- DisinfoDesk Delivery Instructions
- Was ist DisinfoDesk?
- ViralAnalysis.tsx
- OnboardingTour.tsx
- AppUpdate
- models.ts
- ui.ts
- e2e.yml
- version
- OmniSearch.tsx
- pwa.test.ts
- Theory
- appUpdate.test.ts
- virality.worker.ts
- eslint.config.js
- steps
- steps
- draft
- check-bundle.mjs
- SystemDiagnostics.tsx
- ToastContext.tsx
- vendorChunks.ts
- vitest.setup.ts
- major_upgrade_prep_2026-05.md
- i18next migration
- extract-locales.mjs
- Object Stores
- deploy
- ref_node_fs
- Security Policy
- localizedContent.ts
- changelog.test.ts
- IndexedDB Architecture & Optimization Guide
- DisinfoDesk — System Audit 2026-12-01
- Copilot Instructions for DisinfoDesk
- build
- include
- env
- AIProvider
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

## God Nodes (most connected - your core abstractions)
1. `vitest` - 97 edges
2. `react` - 72 edges
3. `Button` - 62 edges
4. `react-i18next` - 54 edges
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

## Communities (184 total, 12 thin omitted)

### Community 0 - "secureApiKeyService.ts"
Cohesion: 0.06
Nodes (36): KeyDatabase, commit(), findMaterial(), importKey(), isCryptoKey(), isMaterial(), isSameKey(), isStale() (+28 more)

### Community 1 - "App.tsx"
Cohesion: 0.07
Nodes (41): App(), AuthorLibrary, DangerousNarratives, Dashboard, DatabaseManager, DebunkChat, FactCheckWizard, GlobalEffects() (+33 more)

### Community 2 - "cn"
Cohesion: 0.08
Nodes (41): cn(), CyberDivider, EmptyStateProps, ErrorFallback(), LoadingContainer, LoadingContainerProps, Skeleton, SkeletonGroup (+33 more)

### Community 3 - "sourceAttribution.ts"
Cohesion: 0.08
Nodes (37): exportAnalysis(), ReferenceItem, addFooter(), addHeader(), ChatMessage, COLORS, ensureSpace(), exportChatPDF() (+29 more)

### Community 4 - "package.json"
Cohesion: 0.06
Nodes (46): description, devDependencies, @axe-core/playwright@^4.11.3, esbuild@^0.28.2, eslint@^10.4.1, fake-indexeddb@^6.2.8, @fontsource-variable/fira-code@^5.3.0, @fontsource-variable/inter@^5.3.0 (+38 more)

### Community 5 - "theoryCatalog.ts"
Cohesion: 0.10
Nodes (34): useTheoryEditorLogic(), ESOTERIC_THEORIES_DE, ESOTERIC_THEORIES_EN, GEOPOLITICS_THEORIES_DE, GEOPOLITICS_THEORIES_EN, HISTORICAL_THEORIES_DE, HISTORICAL_THEORIES_EN, DATA_VERSION (+26 more)

### Community 6 - "react"
Cohesion: 0.12
Nodes (28): ErrorBoundaryProps, ErrorBoundaryState, LinkedAuthorsProps, PrivacySection, ChromeBuiltInPanel(), ChromeBuiltInPanelProps, DataSovereignty(), InterfaceMatrix() (+20 more)

### Community 7 - "@playwright/test"
Cohesion: 0.07
Nodes (23): Changelog, Cursor Cloud specific instructions, Non-obvious gotchas, Optional (out of default cloud scope), Product scope, Services (what to run), Standard verification commands, Toolchain (+15 more)

### Community 8 - "aiOrchestrationService.ts"
Cohesion: 0.12
Nodes (33): running, runOnce(), TheoryAnalysis, useTheoryAnalysis(), checkRateLimit(), aiConfigFromSettings(), analyzeTheoryRouted(), analyzeTheoryViaProviders() (+25 more)

### Community 9 - "shareSchema.ts"
Cohesion: 0.10
Nodes (35): SharedView, CatalogEntry(), ForeignText(), Heading(), HomeLink(), InvalidLink(), SharedView(), content (+27 more)

### Community 10 - "DisinfoDesk — Full-Scale Deep Audit & Master-Plan"
Cohesion: 0.05
Nodes (31): ErrorBoundary, createTestStore(), Wrapper(), 10. Vollständiger Umsetzungs-Masterplan (sequentiell, Low-End-tauglich), 11. Zusätzliche Empfehlungen & Nice-to-Haves (nach P2), 1. Executive Summary, 2. Aktueller Repo- & App-Status, 3. Deep Architecture & Tech-Stack Review (+23 more)

### Community 11 - "aiProviderService.ts"
Cohesion: 0.09
Nodes (36): acceptsEffort(), anthropicHeaders(), asPrompt(), callChrome(), CallConfig, ConnectionResult, Credentials, guardMessage() (+28 more)

### Community 12 - "MyAnalyses.tsx"
Cohesion: 0.10
Nodes (28): MyAnalyses, Content(), Dashboard(), Recent(), RecentItem, Section(), Start(), TASKS (+20 more)

### Community 13 - "FactCheckWizard.tsx"
Cohesion: 0.11
Nodes (28): EvidenceParts(), Claims(), EvidenceSummary(), Origin(), retrievalText(), AnalysisStep(), ExportStep(), FactCheckWizard() (+20 more)

### Community 14 - "web/types.ts"
Cohesion: 0.09
Nodes (25): LinkedAuthors(), AUTHORS_DATA, DECEASED_AUTHORS, UNREVIEWED_AUTHORS, SeedAuthor, AUTHORS_FULL, THEORIES_EN_FULL, THEORIES_DE (+17 more)

### Community 15 - "DebunkChat.tsx"
Cohesion: 0.08
Nodes (15): buildContextBrief(), ChatContext, ChatHeader(), ChatSkeleton(), DebunkChat(), LiveSession, ReactiveCore(), TextMessageBubble() (+7 more)

### Community 16 - "Button"
Cohesion: 0.16
Nodes (30): AuthorDetail, AuthorDetail(), AuthorDetailContext, DetailContent(), DetailHeader(), useAuthorDetail(), useAuthorDetailLogic(), useSettingsPageLogic() (+22 more)

### Community 17 - "retention"
Cohesion: 0.06
Nodes (33): concurrency, cancel-in-progress, group, default, description, type, DRY_RUN, GH_TOKEN (+25 more)

### Community 18 - "chromeBuiltInService.ts"
Cohesion: 0.13
Nodes (27): guardPromptInput(), validateChatResponse(), historyToMessages(), isChromeModelId(), resetChatSessionsForProvider(), ROUTING_ERRORS, streamRoutedChat(), yieldChunked() (+19 more)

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
Cohesion: 0.09
Nodes (27): EXFIL_PATTERNS, INJECTION_PATTERNS, PromptGuardResult, PURIFY_CONFIG, sanitizeToPlainText(), ChatResponseSchema, clean(), EnhanceTagsSchema (+19 more)

### Community 23 - "DatabaseManager.tsx"
Cohesion: 0.11
Nodes (22): DataBankSelector(), DatabaseManager(), DatabaseRecord, DeepInspector(), HoloGrid(), ScrambleText(), Tab, useVault() (+14 more)

### Community 24 - "geminiService.ts"
Cohesion: 0.15
Nodes (24): useDebunkChatLogic(), trackCost(), callHttp(), validateEnhanceText(), validateMediaAnalysis(), validateProviderResponse(), AIConfig, analyzeMediaWithGemini() (+16 more)

### Community 25 - "cryptoGuard.ts"
Cohesion: 0.12
Nodes (16): News(), compressData(), decompressData(), CRYPTO_ALGO, CryptoGuard, deleteLegacyKey(), masterKeySlot, readLegacyKey() (+8 more)

### Community 26 - "DatabaseServiceCore"
Cohesion: 0.19
Nodes (6): DatabaseServiceCore, requestResult(), BatchOperation, StoreName, Query Performance, **timestamp** (Single-Field Index)

### Community 27 - "MediaCulture.tsx"
Cohesion: 0.13
Nodes (23): MediaCulture, ChartSuspense(), MediaBarPoint, MediaScatterPoint, BrainIcon(), ContentSwitcher(), DatabaseIcon(), FilterChip() (+15 more)

### Community 28 - "compilerOptions"
Cohesion: 0.07
Nodes (26): compilerOptions, allowJs, exactOptionalPropertyTypes, experimentalDecorators, forceConsistentCasingInFileNames, isolatedModules, jsx, lib (+18 more)

### Community 29 - "updates"
Cohesion: 0.07
Nodes (27): include, prefix, dependency-type, update-types, dev-dependencies, production-patches, react-ecosystem, redux-toolkit (+19 more)

### Community 30 - "analysisResult.ts"
Cohesion: 0.12
Nodes (19): TheoryAnalysis, validateTheoryAnalysis(), Answer, parse(), toTheoryDetail(), unreadable(), PROMPT_VERSION, detail (+11 more)

### Community 31 - "DatabaseService"
Cohesion: 0.09
Nodes (7): DatabaseService, MockBroadcastChannel, newSession(), services, **expiresAt** (TTL Index), Primary Indexes, **timestamp_id** (Compound Index)

### Community 32 - "Migration: npm → pnpm v11 — DisinfoDesk"
Cohesion: 0.07
Nodes (27): 0. Vertragliche Festlegungen (aus Phase 2), 1. Pre-Flight: Sicherheits- und Operativ-Checkliste (manuell, vor Phase 4), 2. Bestehende npm-Surface (Inventur), 3. Phasen-Aufbau (5 Schritte), 4. Phase-4 Execution Protocol, 4a) [`package.json`](../../package.json) Scripts, 4b) [`src-tauri/tauri.conf.json`](../../src-tauri/tauri.conf.json) Z. 9–10, 4c) [`playwright.config.ts`](../../playwright.config.ts) Z. 26 (+19 more)

### Community 33 - "index.tsx"
Cohesion: 0.11
Nodes (12): FramedNotice(), UpdateNotice(), root, rootElement, appUpdate, startServiceWorker(), UpdateState, persistor (+4 more)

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
Cohesion: 0.14
Nodes (18): EffortPicker(), EffortPickerProps, LEVELS, CATALOG, DEFAULT_MODELS, Effort, EFFORT_BUDGETS, effortFor() (+10 more)

### Community 38 - "prompts.ts"
Cohesion: 0.19
Nodes (17): promptLangLabel(), wrapUserContent(), chatInstruction(), Draft, EnhanceMode, enhancePrompt(), imagePrompt(), liveInstruction() (+9 more)

### Community 39 - "DisinfoDesk System Audit Report"
Cohesion: 0.08
Nodes (24): 14. Bekannte Limitationen & TODOs, 15. Sicherheits-Checkliste, 16. Performance-Budget, 18. Deployment-Checklist (Final), 19. Fazit, 1. Code-Statistiken, 2. TypeScript-Validierung, 3. ESLint-Analyse (+16 more)

### Community 40 - "dependencies"
Cohesion: 0.09
Nodes (23): dependencies, dompurify@^3.5.0, @google/genai@^2.7.0, html2canvas@^1.4.1, i18next@^26.7.2, lucide-react@^1.17.0, react@^19.2.6, react-error-boundary@^6.1.2 (+15 more)

### Community 41 - "databaseService.ts"
Cohesion: 0.17
Nodes (14): AnalysisItem, DBSchema, PerformanceMetrics, QueryOptions, StorageStats, MediaType, FONT_SIZES, FontSize (+6 more)

### Community 42 - "useMediaAnalysis.test.ts"
Cohesion: 0.16
Nodes (14): useMediaDetailLogic(), Result, Settings, useMediaAnalysis(), MEDIA_ITEMS, RAW_MEDIA_ITEMS, { analyze }, pending (+6 more)

### Community 43 - "vite.config.ts"
Cohesion: 0.13
Nodes (13): BuildTarget, BuildTargetName, PAGES_MODES, resolveBuildTarget(), TARGETS, buildContentSecurityPolicy(), cspPlugin(), Service Worker / PWA (+5 more)

### Community 44 - "localData.ts"
Cohesion: 0.17
Nodes (17): CACHED_MODELS, LAST_SEEN_VERSION_KEY, LIFETIME_COST_KEY, RENAMED_ITEMS, SESSION_COST_KEY, SHARED_CACHES, SHARED_ERROR_LOG, STORAGE_PREFIX (+9 more)

### Community 45 - "store.ts"
Cohesion: 0.13
Nodes (14): RejectedAction, rtkQueryErrorLogger(), appReducer, migrateOpts, rootPersistConfig, rootReducer(), satireMigrations, satirePersistConfig (+6 more)

### Community 46 - "Layout.test.tsx"
Cohesion: 0.14
Nodes (11): MobileHeaderProps, PAGES, MOBILE_PAGES, NAV_GROUPS, Page, connect(), makeStore(), open() (+3 more)

### Community 47 - "TheoryEditor.tsx"
Cohesion: 0.22
Nodes (17): CoverArtTerminal(), CrossLinkPanel(), EditorHeader(), MainInfoForm(), MetadataPanel(), TheoryEditor(), TheoryEditorContext, TheoryEditorContextType (+9 more)

### Community 48 - "Language"
Cohesion: 0.20
Nodes (13): LanguageContextType, translate(), TranslateOptions, getChatErrorMessage(), Language, buildChatFinalizePayload(), ChatFinalizePayload, ChatVerdict (+5 more)

### Community 49 - "DisinfoDesk Dataset Style Guide"
Cohesion: 0.11
Nodes (17): DisinfoDesk Dataset Style Guide, How to apply, Reporting violations, Rule 1 — Describe, don't diagnose, Rule 2 — Persistence is data, not pathology, Rule 3 — Cite, don't editorialize, Rule 4 — Equivalent register EN/DE, Rule 5 — Quote rather than paraphrase hostile claims (+9 more)

### Community 50 - "init.ts"
Cohesion: 0.21
Nodes (11): buildI18nResources(), buildLanguageResources(), i18nNamespaces, LocaleBundle, deModules, enModules, JsonModule, TranslationLocale (+3 more)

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
Cohesion: 0.17
Nodes (12): DEFAULT_SETTINGS, migrateSettingsV5ToV6(), NO_BACKUP_LOG_ID, NO_INCOGNITO_LOG_ID, notes(), SettingsV5, consumers, files (+4 more)

### Community 55 - "settingsSlice.ts"
Cohesion: 0.17
Nodes (8): SettingsContext, SettingsContextType, SettingsV3, initialState, settingsSlice, SettingsState, AppSettings, SystemLog

### Community 56 - "DisinfoDesk — System Audit 2026-06-02"
Cohesion: 0.12
Nodes (18): useDomainTranslation(), Agent-Workspace, Architektur & Daten, Audits & Status, Copilot (GitHub), DisinfoDesk — Dokumentationsindex, Mitwirkung & Release, Completed (merged #52–#77) (+10 more)

### Community 57 - "sanitizeAIOutput"
Cohesion: 0.16
Nodes (15): sanitizeAIOutput(), AIRequestConfig, aiApi, mapAiError(), sanitizeTheoryDetail(), TAGS, toOrchestrationConfig(), { analyze, satire, image } (+7 more)

### Community 58 - "Major Upgrade Preparation — 2026-05"
Cohesion: 0.11
Nodes (18): Aktueller Stand (nach Housekeeping), Architektur-Risiko-Hotspots im Repo, Empfohlene Upgrade-Wellen (optimal für Review + Rollback), Hohe Relevanz / Höheres Risiko, Major Upgrade Preparation — 2026-05, Mittlere Relevanz / Mittleres Risiko, Offene Major-Kandidaten (aus `pnpm outdated --long`), Operatives Protokoll für jede Welle (+10 more)

### Community 59 - "attributes"
Cohesion: 0.11
Nodes (17): description, label, options, placeholder, value, body, attributes, id (+9 more)

### Community 60 - "desktop-checks.mjs"
Cohesion: 0.27
Nodes (16): withApp(), assert(), attempt(), checkFirstStart(), checkRestart(), checkRoutes(), completeOnboarding(), entryAssets() (+8 more)

### Community 61 - "SatireGenerator.tsx"
Cohesion: 0.25
Nodes (15): ClassifiedArtifact(), ConfigDeck(), DarkNetArtifact(), EntropyCanvas(), FabricationTerminal(), ModuleSelector(), ParanoiaSlider(), ResultViewer() (+7 more)

### Community 62 - "SettingsContext.test.tsx"
Cohesion: 0.12
Nodes (12): deleteAllData(), confirm, db, deletion, persistor, reload, store, wrapper() (+4 more)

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

### Community 67 - "Badge"
Cohesion: 0.28
Nodes (15): ContentSwitcher(), DangerMatrixView(), DocumentationView(), FAQView(), GlossaryView(), GuideView(), Help(), HelpContext (+7 more)

### Community 68 - "Layout.tsx"
Cohesion: 0.26
Nodes (14): isSearchShortcut(), Menu, subscribeToConnection(), useInstallPrompt(), useMenu(), useOnline(), useSearchShortcut(), Layout() (+6 more)

### Community 69 - "MediaDetail.tsx"
Cohesion: 0.27
Nodes (15): COMPLEXITY_COLORS, FactCheckNotes(), MediaDetail(), MediaDetailAnalysis(), MediaDetailConnections(), MediaDetailContext, MediaDetailContextType, MediaDetailHeader() (+7 more)

### Community 70 - "ModelPicker.tsx"
Cohesion: 0.19
Nodes (14): ModelCard(), ModelCardProps, ModelNote(), ModelPicker(), OtherModels(), OtherModelsProps, ProviderLook, useAvailableModels() (+6 more)

### Community 71 - "appListeners.ts"
Cohesion: 0.15
Nodes (7): THEORIES_DE_FULL, addAppListener, AppStartListening, listenerMiddleware, startAppListening, theoriesAdapter, AppDispatch

### Community 72 - "[Unreleased]"
Cohesion: 0.12
Nodes (16): [2.0.0] - 2026-05-08, [2.0.2] - 2026-05-08, Added, Added, Before 2.0.0, Changed, Changed, Changed (+8 more)

### Community 73 - "CONTRIBUTING.md"
Cohesion: 0.12
Nodes (15): 10. AI / Cursor / Graphify (optional), 11. Pull requests, 12. Release checklist, 13. Beiträge (Deutsch), 1. Ground rules, 2. Environment & toolchain, 3. Daily workflow, 4. TypeScript (`tsconfig.json`) (+7 more)

### Community 74 - "DisinfoDesk Release Checklist (Executable)"
Cohesion: 0.12
Nodes (15): DisinfoDesk Release Checklist (Executable), Freigabeentscheidung, Gate 0 - Scope und PRD-Fit, Gate 1 - Security und Datenintegritaet (hartes Gate), Gate 2 - Korrektheit und Determinismus (hartes Gate), Gate 3 - Architektur und Wartbarkeit, Gate 4 - UX, Accessibility und Produktqualitaet, Gate 5 - Performance und Stabilitaet (+7 more)

### Community 75 - "with"
Cohesion: 0.12
Nodes (16): runs-on, steps, timeout-minutes, jobs, e2e, if, name, run (+8 more)

### Community 76 - "steps"
Cohesion: 0.12
Nodes (16): name, runs-on, steps, timeout-minutes, jobs, graphify, if, name (+8 more)

### Community 77 - "What is DisinfoDesk?"
Cohesion: 0.12
Nodes (16): AI Provider Setup, Build Optimizations, Commands, Contributing, Deployment, Documentation & AI workspace, 🇬🇧 English, Features (+8 more)

### Community 79 - "AuthorLibrary.tsx"
Cohesion: 0.25
Nodes (14): AuthorLibrary(), AuthorLibraryContext, AuthorLibraryProvider(), CategoryKey, HolographicCard, LibraryContent(), LibraryHeader, NetworkGraph (+6 more)

### Community 80 - "OnboardingTour.test.tsx"
Cohesion: 0.24
Nodes (7): ConsentGuard(), PRIVACY_POLICY_VERSION, makeStore(), open(), TEXTS, hasValidPrivacyConsent(), isConsentGateOpen()

### Community 81 - "Category"
Cohesion: 0.13
Nodes (14): CATEGORY_COLORS, VIZ_COLORS, Category, ESOTERIC, GEOPOLITICS, HEALTH, HISTORICAL, MODERN_MYTHS (+6 more)

### Community 82 - "aiCostService.ts"
Cohesion: 0.22
Nodes (13): buckets, calculateCost(), checkBudget(), CostSummary, estimateTokens(), FREE_PROVIDERS, getCostSummary(), getLifetimeCost() (+5 more)

### Community 83 - "databaseServiceCore.ts"
Cohesion: 0.22
Nodes (11): BATCH_DELAY, BATCH_MAX_SIZE, BROADCAST_CHANNEL, CACHE_MAX_SIZE, CACHE_TTL, DB_NAME, DB_VERSION, QUOTA_WARNING_THRESHOLD (+3 more)

### Community 84 - "theoriesSlice.ts"
Cohesion: 0.14
Nodes (7): initialState, RootStateSubset, selectAllTheories, selectTagStats, theoriesSlice, TheoriesState, SortOption

### Community 85 - "chrome-ai.d.ts"
Cohesion: 0.13
Nodes (8): LanguageModelCreateOptions, LanguageModelDownloadMonitor, LanguageModelDownloadProgressEvent, LanguageModelLanguageOption, LanguageModelPrompt, LanguageModelSession, LanguageModelStatic, Window

### Community 86 - "CLAUDE.md"
Cohesion: 0.13
Nodes (14): Adding a new page, Architecture (big picture), CI/CD, Commands, Critical guardrails, Graphify (knowledge graph), Key management & secrets, Path alias (+6 more)

### Community 87 - "Manuelle Kommentare zum Audit"
Cohesion: 0.13
Nodes (14): Asymmetrie zwischen Theory und Author/Media, Auto-generierte Inventar-Tabellen, Bilinguale Konsistenz, Content Audit — DisinfoDesk, Coverage je Kategorie, Einträge mit Quality-Score < 5 (Phase-2-Backlog), Längen-Konsistenz von `shortDescription`, Manuelle Kommentare zum Audit (+6 more)

### Community 88 - "Graphify & MCP — Setup, Konfiguration und Betrieb (DisinfoDesk)"
Cohesion: 0.13
Nodes (15): 10. Verwandte Dateien und Regeln, 11. Produkt- und Lieferdokumente, 1. Zweck, 2. Voraussetzungen, 3. Graph lokal erzeugen / aktualisieren, 4. Python-Paket `mcp` (Pflicht für MCP), 5.1 Projektdatei, 5.2 Launcher-Skript (+7 more)

### Community 89 - "RELEASE_TEMPLATE.md"
Cohesion: 0.13
Nodes (14): Breaking Changes, Build / CI, Contributors, Data, Desktop Builds, Full Changelog, Highlights, Known Limitations (+6 more)

### Community 90 - "useHelpContent.tsx"
Cohesion: 0.14
Nodes (13): DangerProtocolInfo, DOC_ICONS, DocSection, FAQItem, GlossaryTerm, GUIDE_STEP_ICONS, HelpTab, RawDanger (+5 more)

### Community 91 - "inventedValues.test.tsx"
Cohesion: 0.19
Nodes (5): SidebarProps, APP_VERSION, RANDOM_CALLS, sources, version

### Community 92 - "TheoryList.tsx"
Cohesion: 0.32
Nodes (13): ArchiveGridCard, ArchiveListRow, ArchiveTerminalRow, DataTelemetryRibbon, FilterHUD, HeaderSection, TheoryImage, TheoryList() (+5 more)

### Community 93 - "settingsV4.ts"
Cohesion: 0.26
Nodes (12): getDefaultModel(), resolveModel(), isProvider(), migrateSettingsV3ToV4(), MODEL_REPLACED_LOG_ID, Repair, repair(), REPLACED_PROVIDERS (+4 more)

### Community 94 - "vitest"
Cohesion: 0.14
Nodes (6): TranslationNamespace, sources, onComplete, modules, useTranslationMock, vitest

### Community 95 - "ci-cd.yml"
Cohesion: 0.14
Nodes (13): concurrency, cancel-in-progress, group, env, CI, NODE_VERSION, name, on (+5 more)

### Community 96 - "graphify-graph.yml"
Cohesion: 0.14
Nodes (13): concurrency, cancel-in-progress, group, upload_artifact, name, on, workflow_dispatch, permissions (+5 more)

### Community 97 - "rust-notices.mjs"
Cohesion: 0.19
Nodes (12): crates, isMacro(), licenseTexts(), linkedCrates(), metadata, output, render(), root (+4 more)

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

### Community 103 - "ViralAnalysis.tsx"
Cohesion: 0.23
Nodes (9): ViralAnalysis, AdvancedPropagationNetwork, Agent, AgentState, AgentType, LazyTelemetryChart, Particle, TacticalPanel() (+1 more)

### Community 104 - "OnboardingTour.tsx"
Cohesion: 0.26
Nodes (11): Agreement(), LanguageChoice(), LANGUAGES, OnboardingTour(), PrivacySummary(), Step, StepButtons(), StepButtonsProps (+3 more)

### Community 106 - "models.ts"
Cohesion: 0.17
Nodes (11): AnalysisOrigin, BiasMethodology, Difficulty, EvidenceTier, FactCheckVerdict, HarmLevel, PoliticalLean, RelatedTheoryLink (+3 more)

### Community 107 - "ui.ts"
Cohesion: 0.17
Nodes (10): BeforeInstallPromptEvent, ISpeechRecognition, IWindow, RadarDataPoint, SatireArchetype, SatireSubject, ScatterDataPoint, SpeechRecognitionErrorEvent (+2 more)

### Community 108 - "e2e.yml"
Cohesion: 0.17
Nodes (11): concurrency, cancel-in-progress, group, name, on, pull_request, push, permissions (+3 more)

### Community 109 - "version"
Cohesion: 0.17
Nodes (12): jobs, version, web, version, name, outputs, runs-on, timeout-minutes (+4 more)

### Community 110 - "OmniSearch.tsx"
Cohesion: 0.35
Nodes (10): OmniSearch(), OmniSearchContext, OmniSearchContextType, OmniSearchLayout(), OmniSearchProvider(), SearchFooter(), SearchHeader(), SearchResult (+2 more)

### Community 111 - "pwa.test.ts"
Cohesion: 0.22
Nodes (8): manifest, SHORTCUT_ICONS, workbox, IMAGE_CACHE, sources, web, vite-plugin-pwa@^1.3.0, vite-plugin-pwa

### Community 112 - "Theory"
Cohesion: 0.35
Nodes (9): EntityState, migrateEntity(), migrateEntityState(), migrateRelatedIdsToRelatedTheories(), migrateV4ToV5(), __testing, TheoriesPersistedV4, baseTheory (+1 more)

### Community 113 - "appUpdate.test.ts"
Cohesion: 0.22
Nodes (5): Container, offerVersion(), Registration, reload, Worker

### Community 114 - "virality.worker.ts"
Cohesion: 0.20
Nodes (9): Agent, agents, AgentState, AgentType, params, Particle, particles, render() (+1 more)

### Community 115 - "eslint.config.js"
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

### Community 120 - "SystemDiagnostics.tsx"
Cohesion: 0.29
Nodes (5): Content, FILES, Licenses(), Fact(), SystemDiagnostics()

### Community 121 - "ToastContext.tsx"
Cohesion: 0.31
Nodes (8): ToastContainer(), ToastItem(), ToastMessage, ToastProps, ToastType, APP_CONFIG, ToastContext, ToastContextType

### Community 122 - "vendorChunks.ts"
Cohesion: 0.38
Nodes (7): belongsTo(), CHUNKS, isSharedHelper(), matches(), packageOf(), vendorChunkOf(), vendorGroups

### Community 123 - "vitest.setup.ts"
Cohesion: 0.20
Nodes (3): indexedDB, IntersectionObserverMock, ResizeObserverMock

### Community 124 - "major_upgrade_prep_2026-05.md"
Cohesion: 0.20
Nodes (8): concurrency, cancel-in-progress, group, name, on, push, workflow_dispatch, tags

### Community 125 - "i18next migration"
Cohesion: 0.20
Nodes (10): Bilingual static data, i18next migration, Key styles (both supported), New strings, Non-React code (services), Optional follow-ups, Regenerate JSON from legacy TS (if needed), Runtime (+2 more)

### Community 126 - "extract-locales.mjs"
Cohesion: 0.22
Nodes (4): @vitejs/plugin-react-swc@^4.3.1, @vitejs/plugin-react-swc, outDir, root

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

### Community 131 - "localizedContent.ts"
Cohesion: 0.36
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

### Community 139 - "AIProvider"
Cohesion: 0.29
Nodes (7): ModelPickerProps, CostEntry, TrackedCall, ProviderResponse, ChatRouteConfig, AnalyzeTheoryArgs, AIProvider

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
Cohesion: 0.40
Nodes (4): TheoryImportSchema, TheoryImportT, TheorySchema, TheorySchemaT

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
- **23 isolated node(s):** `bash`, `LOW`, `MEDIUM`, `HIGH`, `EXTREME` (+18 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1353 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `secureApiKeyService.ts`, `App.tsx`, `sourceAttribution.ts`, `changelog.test.ts`, `localizedContent.ts`, `react`, `theoryCatalog.ts`, `aiOrchestrationService.ts`, `shareSchema.ts`, `DisinfoDesk — Full-Scale Deep Audit & Master-Plan`, `aiProviderService.ts`, `MyAnalyses.tsx`, `FactCheckWizard.tsx`, `web/types.ts`, `DebunkChat.tsx`, `chromeBuiltInService.ts`, `package.json`, `aiValidationSchemas.ts`, `DatabaseManager.tsx`, `geminiService.ts`, `cryptoGuard.ts`, `analysisResult.ts`, `DatabaseService`, `index.tsx`, `aiModels.ts`, `prompts.ts`, `useMediaAnalysis.test.ts`, `vite.config.ts`, `store.ts`, `Layout.test.tsx`, `Language`, `init.ts`, `system.ts`, `settingsSlice.ts`, `sanitizeAIOutput`, `SettingsContext.test.tsx`, `ref_node_path`, `security.test.ts`, `ModelPicker.tsx`, `appListeners.ts`, `OnboardingTour.test.tsx`, `aiCostService.ts`, `databaseServiceCore.ts`, `inventedValues.test.tsx`, `settingsV4.ts`, `theoriesSlice.test.ts`, `helpers.test.ts`, `pwa.test.ts`, `Theory`, `appUpdate.test.ts`, `SystemDiagnostics.tsx`, `vendorChunks.ts`, `extract-locales.mjs`?**
  _High betweenness centrality (0.204) - this node is a cross-community bridge._
- **What connects `bash`, `LOW`, `MEDIUM` to the rest of the system?**
  _23 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `secureApiKeyService.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05721153846153846 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `App.tsx`, `cn`, `localizedContent.ts`, `package.json`, `aiOrchestrationService.ts`, `shareSchema.ts`, `DisinfoDesk — Full-Scale Deep Audit & Master-Plan`, `MyAnalyses.tsx`, `FactCheckWizard.tsx`, `DebunkChat.tsx`, `Button`, `DatabaseManager.tsx`, `MediaCulture.tsx`, `index.tsx`, `aiModels.ts`, `dependencies`, `useMediaAnalysis.test.ts`, `Layout.test.tsx`, `TheoryEditor.tsx`, `settingsSlice.ts`, `SatireGenerator.tsx`, `SettingsContext.test.tsx`, `Badge`, `Layout.tsx`, `MediaDetail.tsx`, `ModelPicker.tsx`, `AuthorLibrary.tsx`, `OnboardingTour.test.tsx`, `useHelpContent.tsx`, `inventedValues.test.tsx`, `TheoryList.tsx`, `ViralAnalysis.tsx`, `OnboardingTour.tsx`, `OmniSearch.tsx`, `SystemDiagnostics.tsx`, `ToastContext.tsx`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07012987012987013 - nodes in this community are weakly interconnected._
- **Why does `jobs` connect `version` to `build`, `major_upgrade_prep_2026-05.md`, `draft`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.07918367346938776 - nodes in this community are weakly interconnected._