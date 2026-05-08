# Graph Report - DisinfoDesk  (2026-05-08)

## Corpus Check
- 115 files · ~777,977 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 473 nodes · 595 edges · 22 communities detected
- Extraction: 87% EXTRACTED · 13% INFERRED · 0% AMBIGUOUS · INFERRED: 79 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 27|Community 27]]

## God Nodes (most connected - your core abstractions)
1. `DatabaseService` - 37 edges
2. `useLanguage()` - 14 edges
3. `analyzeTheoryWithGemini()` - 12 edges
4. `trackCost()` - 11 edges
5. `useAppDispatch()` - 10 edges
6. `sanitizeAIOutput()` - 10 edges
7. `callProvider()` - 9 edges
8. `analyzeMediaWithGemini()` - 8 edges
9. `generateSatireTheory()` - 8 edges
10. `getAiClient()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `callProvider()` --calls--> `generateTextLocally()`  [INFERRED]
  apps/web/services/aiProviderService.ts → packages/ai-core/src/transformersFallback.ts
- `analyzeTheoryWithGemini()` --calls--> `analyzeTheoryLocally()`  [INFERRED]
  apps/web/services/geminiService.ts → packages/ai-core/src/transformersFallback.ts
- `generateSatireTheory()` --calls--> `generateSatireLocally()`  [INFERRED]
  apps/web/services/geminiService.ts → packages/ai-core/src/transformersFallback.ts
- `handleExportPDF()` --calls--> `exportChatPDF()`  [INFERRED]
  apps/web/components/DebunkChat.tsx → apps/web/services/pdfExportService.ts
- `testProviderConnection()` --calls--> `getLocalFallbackStatus()`  [INFERRED]
  apps/web/services/aiProviderService.ts → packages/ai-core/src/transformersFallback.ts

## Communities

### Community 0 - "Community 0"
Cohesion: 0.04
Nodes (27): GlobalEffects(), useAuthorDetailLogic(), useAuthorLibraryLogic(), ConsentGuard(), LiveInterceptFeed(), useDangerousNarrativesLogic(), useVaultLogic(), handleExportPDF() (+19 more)

### Community 1 - "Community 1"
Cohesion: 0.08
Nodes (33): calculateCost(), checkBudget(), checkRateLimit(), estimateTokens(), getCostSummary(), getLifetimeCost(), getSessionCosts(), trackCost() (+25 more)

### Community 2 - "Community 2"
Cohesion: 0.11
Nodes (1): DatabaseService

### Community 3 - "Community 3"
Cohesion: 0.2
Nodes (14): addFooter(), addHeader(), ensureSpace(), exportChatPDF(), exportElementPDF(), exportFactCheckPDF(), loadHtml2Canvas(), loadJsPDF() (+6 more)

### Community 4 - "Community 4"
Cohesion: 0.18
Nodes (15): testProviderConnection(), analyzeTheoryLocally(), chatLocally(), classifyLocally(), disposeFallbackModels(), generateSatireLocally(), generateTextLocally(), getClassificationPipeline() (+7 more)

### Community 5 - "Community 5"
Cohesion: 0.14
Nodes (5): escapeXML(), generateArt(), generateProceduralConfig(), utf8_to_b64(), pick()

### Community 6 - "Community 6"
Cohesion: 0.12
Nodes (1): RateLimiter

### Community 7 - "Community 7"
Cohesion: 0.23
Nodes (12): analyzeTheoryLocally(), chatLocally(), classifyLocally(), disposeFallbackModels(), generateSatireLocally(), generateTextLocally(), getClassificationPipeline(), getSummaryPipeline() (+4 more)

### Community 8 - "Community 8"
Cohesion: 0.22
Nodes (5): compressData(), CryptoGuard, decompressData(), run(), main()

### Community 9 - "Community 9"
Cohesion: 0.27
Nodes (11): addSortIndicators(), enableUI(), getNthColumn(), getTable(), getTableBody(), getTableHeader(), loadColumns(), loadData() (+3 more)

### Community 10 - "Community 10"
Cohesion: 0.18
Nodes (3): downloadFactCheckReport(), safeFilePart(), handleExportReport()

### Community 11 - "Community 11"
Cohesion: 0.4
Nodes (8): buildAutoSection(), countAuthors(), countMedia(), extractEntryBlocks(), fmtTable(), loadCategoryEntries(), main(), readSafe()

### Community 12 - "Community 12"
Cohesion: 0.35
Nodes (8): a(), B(), D(), g(), i(), k(), Q(), y()

### Community 13 - "Community 13"
Cohesion: 0.22
Nodes (2): IntersectionObserverMock, ResizeObserverMock

### Community 15 - "Community 15"
Cohesion: 0.29
Nodes (2): checkKey(), onFocus()

### Community 16 - "Community 16"
Cohesion: 0.54
Nodes (7): computeIntegrityHash(), deleteSecret(), getOrCreateWrappingKey(), getSecret(), openKeyDb(), setSecret(), verifyKeyIntegrity()

### Community 17 - "Community 17"
Cohesion: 0.33
Nodes (1): ErrorBoundary

### Community 19 - "Community 19"
Cohesion: 0.7
Nodes (4): migrateEntity(), migrateEntityState(), migrateRelatedIdsToRelatedTheories(), migrateV4ToV5()

### Community 20 - "Community 20"
Cohesion: 0.5
Nodes (2): createTimeline(), inferBirthYear()

### Community 22 - "Community 22"
Cohesion: 0.7
Nodes (4): goToNext(), goToPrevious(), makeCurrent(), toggleClass()

### Community 24 - "Community 24"
Cohesion: 0.5
Nodes (2): rtkQueryErrorLogger(), createMiddleware()

### Community 27 - "Community 27"
Cohesion: 0.67
Nodes (2): render(), spawnParticles()

## Knowledge Gaps
- **Thin community `Community 2`** (36 nodes): `DatabaseService`, `.checkMemoryPressure()`, `.checkQuota()`, `.cleanupExpiredRecords()`, `.clear()`, `.constructor()`, `.delete()`, `.deleteBatch()`, `.ensureDBOpen()`, `.executeTransaction()`, `.exportFullDatabase()`, `.flushBatch()`, `.get()`, `.getAll()`, `.getAnalysis()`, `.getCacheKey()`, `.getFromCache()`, `.getImageBlob()`, `.getMediaAnalysis()`, `.getPerformanceMetrics()`, `.getStorageStats()`, `.invalidateCache()`, `.measureTransaction()`, `.notifySubscribers()`, `.put()`, `.putBatch()`, `.query()`, `.retryTransaction()`, `.saveAnalysis()`, `.saveChat()`, `.saveImageBlob()`, `.saveSatire()`, `.scheduleCleanup()`, `.setInCache()`, `.streamAll()`, `.subscribe()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 6`** (16 nodes): `security.ts`, `createSafeDownloadLink()`, `escapeHtml()`, `generateNonce()`, `hashString()`, `isAllowedOrigin()`, `isSecureContext()`, `isValidApiKey()`, `isValidUrl()`, `RateLimiter`, `.canMakeRequest()`, `.constructor()`, `.getRemainingCalls()`, `.getResetTimeMs()`, `sanitizeFilename()`, `sanitizeHtml()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 13`** (9 nodes): `vitest.setup.ts`, `IntersectionObserverMock`, `.disconnect()`, `.observe()`, `.unobserve()`, `ResizeObserverMock`, `.disconnect()`, `.observe()`, `.unobserve()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 15`** (8 nodes): `Layout.tsx`, `checkKey()`, `handleAppInstalled()`, `handleInstallPrompt()`, `handleKeyDown()`, `handleOffline()`, `handleOnline()`, `onFocus()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 17`** (7 nodes): `ErrorBoundary.tsx`, `ErrorBoundary`, `.componentDidCatch()`, `.constructor()`, `.getDerivedStateFromError()`, `.logErrorToService()`, `.render()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 20`** (5 nodes): `authors.ts`, `createRichBio()`, `createTimeline()`, `inferBirthYear()`, `inferOccupations()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 24`** (4 nodes): `errorLogger.ts`, `errorLogger.test.ts`, `rtkQueryErrorLogger()`, `createMiddleware()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 27`** (4 nodes): `virality.worker.ts`, `initSimulation()`, `render()`, `spawnParticles()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `DatabaseService` connect `Community 2` to `Community 8`, `Community 1`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Why does `analyzeTheoryWithGemini()` connect `Community 1` to `Community 2`, `Community 4`, `Community 7`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `useLanguage()` (e.g. with `useSettingsPageLogic()` and `useAuthorDetailLogic()`) actually correct?**
  _`useLanguage()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Are the 8 inferred relationships involving `analyzeTheoryWithGemini()` (e.g. with `.getAnalysis()` and `wrapUserContent()`) actually correct?**
  _`analyzeTheoryWithGemini()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `trackCost()` (e.g. with `callProvider()` and `analyzeTheoryWithGemini()`) actually correct?**
  _`trackCost()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 9 inferred relationships involving `useAppDispatch()` (e.g. with `GlobalEffects()` and `LanguageProvider()`) actually correct?**
  _`useAppDispatch()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.04 - nodes in this community are weakly interconnected._