# ADR-0012: Local-First Hybrid Intelligence, Deterministic Task Registry & Shared Capability Contracts

- **Status:** Accepted
- **Date:** 2026-12-03
- **Issues:** `#431` (parent epic), `#432`, `#433`, `#185`, `#182`, `#203`–`#207`, `#398`, `#150`, `#152`, `#226`

## 1. Pinned Discovery Baseline

| Repository | Pinned Commit SHA | Inspected Reference Artifacts | License / Reuse Decision |
| --- | --- | --- | --- |
| `qnbs/DisinfoDesk` | `4b815282e9e2a9d5edda124d59bc3a578db8d68a` | `apps/web/services/{aiOrchestrationService,chatRoutingService,aiProviderService,geminiService,chromeBuiltInService,secureApiKeyService}.ts`, `types/state.ts`, `config/aiModels.ts` | Target repository (MIT). Measured bundle baseline: `980,503 / 1,150,000 B` initial JS (`85.3%`, `169.5 kB` headroom), `183.52 kB` CSS (`25.16 kB` gz). |
| `qnbs/WorldScript-Studio` | `495dc377b8519a01081250f0aeea7db10c2909e5` | `docs/adr/0011-ai-heuristic-fallbacks.md` | Adapt pattern only (no wholesale copy): lightweight per-operation heuristic registry attached at the existing provider/orchestration seam instead of a second orchestrator; explicit fallback envelope + degraded UX badge. |
| `qnbs/AI-Research-Orchestrator` | `3d087e8437bfe0cbdbaabda2c6157de766395a85` | `src/services/providers/heuristic.ts` | Adapt pattern only: strict typed operation dispatch (never prompt-substring guessing), `AbortSignal` propagation, zero-network local deterministic provider, BM25+ lexical ranking with explicit non-probability disclaimer. |
| `qnbs/CannaGuide-2025` | `5742210efd0d9eeae92d219e77d222e1988a22d0` | `docs/local-ai-developer-guide.md` | Reference for `#439`–`#441` feasibility gates: multi-step WebGPU/VRAM diagnostics, GPU mutex/eviction, lazy-loaded model runtimes. Downloadable inference remains strictly opt-in and gated on measured feasibility (`#440`). |

## 2. DisinfoDesk AI Operation × Engine × Platform Matrix

| Operation (`HybridTaskId`) | Current Entry Point | Cloud API (`gemini`/`xai`/`anthropic`, future `openai`/`openrouter`) | Local Endpoint (`ollama`) | Browser Native (`chrome`) | Deterministic Heuristic (`#433`–`#438`) | Cached Evidence | Offline / No-Key Path |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `analyzeTheory` | `aiOrchestrationService.analyzeTheoryRouted` (RTK `aiApi`) | Supported (`gemini` grounded search; `xai`/`anthropic` structured JSON) | Supported (OpenAI-compat; loopback vs. LAN distinguished) | Supported (`LanguageModel` prompt API) | Planned `#435` (claim/date/entity extraction + curated evidence + abstention) | IndexedDB `analyses` store | Cached evidence + deterministic evidence-first analysis (`#435`), or explicit abstain |
| `debunkChat` | `chatRoutingService.streamRoutedChat` | Supported (SSE / SDK stream) | Supported (NDJSON/SSE stream) | Supported (`promptStreaming`) | Planned `#436` (guided catalog lookup, query reformulation, evidence checklist) | IndexedDB `chats` history | Deterministic local research assistant (`#436`) |
| `enhanceTheory` | `aiOrchestrationService.enhanceTheoryContentRouted` | Supported (`EXPAND`, `RED_TEAM`, `TAGS`) | Supported | Supported | Planned `#438` (local tag/entity/alias/outline suggestions) | — | Deterministic tag/structure suggestions (`#438`) |
| `generateSatire` | `aiOrchestrationService.generateSatireRouted` (`satireSlice`) | Supported | Supported | Supported | Curated offline specimens + `#437` parameterized templates (fiction watermarked) | IndexedDB `satires` | Curated specimens + deterministic templates (`#437`) |
| `analyzeMedia` | `geminiService.analyzeMediaWithGemini` (**known bypass** — to route via `aiOrchestrationService`) | Currently Gemini-only (multi-provider routing coordinated with `#398`) | Planned via shared orchestration | Planned via shared orchestration | Planned `#437` (rhetorical mechanics, media literacy checklist) | IndexedDB `media_analyses` | Cached analysis + deterministic checklist (`#437`) |
| `searchCatalog` | Local catalog filter (`OmniSearch`, `TheoryList`) | Not needed | Not needed | Optional semantic rerank later (`#440`) | Planned `#434` (DE/EN BM25+ lexical retrieval + exact ID/alias/phrase matching) | Bundled static + IndexedDB user entries | 100% offline deterministic BM25+ (`#434`) |
| `generateImage` | `aiOrchestrationService.generateTheoryImageRouted` | Gemini-only (`IMAGE_GEMINI_ONLY`) | Unsupported (explicit) | Unsupported (explicit) | Unsupported (explicit — deterministic SVG art engine remains clearly illustrative) | IndexedDB `blob_storage` | Explicit unsupported notice + illustrative procedural artwork |
| `liveAudioSession` | `geminiService.connectLiveSession` | Gemini Live only | Unsupported (explicit) | Unsupported (explicit) | Unsupported (explicit) | — | Explicit unsupported notice |

*Additional direct network path noted in inventory:* `secureApiKeyService.testApiKey` (`apps/web/services/secureApiKeyService.ts:92`) issues a direct `GET` to `generativelanguage.googleapis.com` for explicit user-initiated key validation (tracked under A-20 / `#203`).

## 3. Architecture Decisions

1. **Single orchestration seam — no second router:** Deterministic heuristics and routing policy attach cleanly inside `apps/web/services/hybrid/` and integrate directly into the existing `aiOrchestrationService.ts` and `chatRoutingService.ts` choke points. Upcoming direct OpenAI (`#397`) and OpenRouter (`#320`–`#330`) adapters plug into the same shared capability, failure-classification, cancellation, and provenance contracts.
2. **Typed task registry (`services/hybrid/heuristicRegistry.ts`):** Pure, bounded-input, versioned per-operation handlers supporting `basic` and `advanced` tiers. Unregistered tasks explicitly abstain (`abstained: true`, `actualEngine: 'unavailable'`, `data: null`) — never fabricating a generic answer.
3. **Five explicit execution policies (`services/hybrid/routingPolicy.ts`):**
   - `selected-provider`: invokes only the user-selected provider; no silent cloud escalation.
   - `local-only`: permits only loopback/local endpoints, browser-native AI, cached evidence, or deterministic heuristics; blocks cloud APIs.
   - `heuristics-only`: zero network calls, zero model inference; deterministic registry only.
   - `eco`: prefers lightweight `basic` deterministic assistance on low-resource devices without cloud cost.
   - `opt-in-hybrid`: tries the selected provider first and falls back to a registered deterministic heuristic on eligible failures (`offline`, `timeout`, `unsupported`, `malformed-output`, `quota`, `auth`), never on `user-abort` or `invalid-input`.
4. **Honest locality & epistemic integrity (`#150`, `#152`):**
   - Loopback endpoints (`localhost`, `127.0.0.1`, `[::1]`) are distinguished from LAN/remote Ollama URLs so remote hosts are never mislabeled on-device.
   - Deterministic heuristic outputs carry `actualEngine: 'deterministic-heuristic'` and explicit limitations; they are never presented as AI model inference or truth detectors, and never infer truth or danger from sentiment or identity.
5. **Zero startup bundle regression (`#226`):** `services/hybrid/` modules are pure TypeScript with zero third-party runtime dependencies and are loaded dynamically alongside AI orchestration, preserving the measured `980.5 kB` (`85.3%`) initial JS budget.

## 4. Ownership Reconciliation

- `#185` / `#182`: parent programme & execution index.
- `#203`–`#207` & `#398`: shared provider contracts, whole-app operation coverage, and local runtime coordination (`#206`).
- `#150` & `#152`: epistemic provenance envelope (`#443`) and non-sentiment evaluation invariants (`#435`, `#444`).
- `#397` & `#320`–`#330`: direct OpenAI and OpenRouter cloud adapters sharing `HybridFailureCategory`, `EngineCapability`, and `HybridResultEnvelope`.

## 5. Execution boundaries in PR #453

| Operation | Selected provider | Opt-in hybrid | Local only | Eco | Heuristics only |
| --- | --- | --- | --- | --- | --- |
| Theory analysis, text chat | Configured text provider | Configured text provider with deterministic fallback on eligible failure before output | Installed browser model with eligible fallback, otherwise deterministic | Basic deterministic | Advanced deterministic |
| Editor enhancement, generated satire | Configured text provider | Configured text provider | Installed browser model | Installed browser model | Unavailable |
| Media analysis, generated image, live voice | Gemini when selected | Gemini when selected | Unavailable | Unavailable | Unavailable |
| Catalog search, curated Generator specimens, procedural illustrations | Local app features | Local app features | Local app features | Local app features | Local app features |

The provider adapters check policy again before constructing a client or reading a stored key. A settings change cancels requests from the previous configuration in the current app instance. Live voice releases the microphone, audio contexts and Gemini session. Data already sent remains with its destination. Saved records remain readable in their original provenance. A fresh request reuses an analysis only when its input, language, execution configuration and engine match.

An Ollama loopback address identifies the first network hop. A daemon can forward a model invocation to a cloud backend, including for a locally named model. Until the app can verify local inference, Local Only and Eco use an installed browser model or a registered heuristic. Selected Provider and Opt-in Hybrid accept an explicit Ollama destination and reject HTTP redirects. Deployment CSP can further limit reachable endpoints. Settings badges describe the address and cannot establish reachability or model location.

Cloud key verification is an explicit Settings action. Since 2026-12-23 (owner decision), opening the model settings also loads the list of the selected cloud provider if a key is stored; Ollama is queried only on request. Both query provider model lists without inference. Local Only and Eco allow loopback Ollama discovery only. Heuristics Only disables network discovery. The browser checks model availability locally and starts a model download only through the dedicated Settings action in a permissive mode. Opening a media entry does not start Gemini inference.

## 6. OpenRouter (#320, #321), added 2026-12-23

Baselines: DisinfoDesk `8a40a35`, WorldScript-Studio `355c9ca` (read only). Facts below come from the
[OpenRouter documentation](https://openrouter.ai/docs) and from anonymous requests to its API on 2026-12-23. No key was
used and nothing was generated.

### Verified facts

| Topic | Fact | Source |
| --- | --- | --- |
| Browser access | `/models`, `/key`, `/chat/completions` and `/auth/keys` allow every origin. `Retry-After` and `X-RateLimit-*` can be read | response headers |
| Key check | `GET /api/v1/key` answers 401 for an invalid key and returns limit, usage and the free requests of the day. The public model list says nothing about a key | [limits](https://openrouter.ai/docs/api-reference/limits) |
| Account balance | `/api/v1/credits` needs a management key. The app can only show the limit of the key, never the balance | [limits](https://openrouter.ai/docs/api-reference/limits) |
| Data policy | `provider.data_collection` is `allow` unless `deny` is sent. `provider.zdr` adds to the setting of the account and cannot loosen it | [routing](https://openrouter.ai/docs/features/provider-routing), [ZDR](https://openrouter.ai/docs/features/zdr) |
| Fallback | `allow_fallbacks` changes the host of a model. Only a `models` array changes the model, also to one that costs money | [fallbacks](https://openrouter.ai/docs/guides/routing/model-fallbacks) |
| Structured output | `response_format` of type `json_schema`. Without `require_parameters` it can be ignored | [structured outputs](https://openrouter.ai/docs/features/structured-outputs) |
| Stream | Lines that begin with `:` are comments. An error after the start arrives with status 200 as a top-level `error`. The usage is in the last chunk | [streaming](https://openrouter.ai/docs/api-reference/streaming) |
| Cost | `usage.cost` is in USD. After a cancellation, some hosts bill the complete answer | [usage](https://openrouter.ai/docs/use-cases/usage-accounting), [streaming](https://openrouter.ai/docs/api-reference/streaming) |
| Free models | 20 requests a minute and 50 a day; 1,000 a day after buying 10 credits | [limits](https://openrouter.ai/docs/api-reference/limits) |
| Sign-in | PKCE with `S256`; `state` comes back; the code works once and for 10 minutes | [OAuth](https://openrouter.ai/docs/use-cases/oauth-pkce) |

### Default model

`z-ai/glm-5.3:free`. Of the 18 free entries in the live list of 489 models, two pass the filter `zdr=strict`, and of
these only this one declares structured outputs. A default is a dated choice: if the model disappears, the app says so
and offers others. It never picks one itself.

### Decisions

1. **No SDK and no second router.** `aiProviderService.ts` stays the only place that calls HTTP providers. Building
   requests and reading streams are separate modules without network access, like `providerMessages.ts`.
2. **Nothing is replaced silently.** The app never sends `models` and never changes to another model, to a paid one or
   to another provider. It also sends `allow_fallbacks: false`, so that another host does not step in unnoticed; if the
   host fails, the app says so and offers to try again. `openrouter/free` picks a model at random and is available only
   as an explicit choice.
3. **Strict by default.** Every request sends `data_collection: "deny"`; one choice with three levels adds `zdr` or
   allows all hosts, because two switches could contradict each other. Only the user can loosen this. If no host is left, the app names the setting as the cause.
4. **Limits.** `Retry-After` is respected. A request is repeated only if no output has arrived. After three
   requests in a row that end with 429, the provider pauses for five minutes; a repetition does not count twice. The
   pause survives a restart and ends early by hand or with another model. `X-RateLimit-Reset` tells OpenRouter's own
   limits on free models from a host without capacity, which sends no such time.
5. **Catalog.** Only a list loaded without a key is stored. One loaded with a key stays in memory and belongs to that key.
6. **Provenance.** The model and the host named in the answer are recorded with the result, in the history and in
   exports. An answer of a model is never a source that was read.
7. **Consent.** OpenRouter and the host of the model receive the input. The privacy notice names both, and its version
   changes, so the app asks again.
8. **Sign-in.** PKCE in the web app, after a test in the subfolder of GitHub Pages; a typed key on the desktop.
   OpenRouter advises against keeping such a key in browser storage. The app stores it encrypted in the key vault like
   every other key, with the limits that `SECURITY.md` describes.

### Compared with WorldScript-Studio

| Part | Decision |
| --- | --- |
| Anonymous catalog for one hour, keyed catalog in memory, generation counter against late results | adopt |
| Pause whose end is stored while the counter is not | adopt |
| `Retry-After` with an upper bound | adopt; waiting must also end on cancellation |
| Key check through the model list | reject: the list is public, use `/api/v1/key` |
| Change to another provider after a limit | reject: decision 2 |
| Unreadable parts of a stream are skipped, errors after the start are not detected | reject: an incomplete answer must be named as such |

### Operations

| Operation | OpenRouter |
| --- | --- |
| Theory analysis, enhancement, generator | structured or text output, only with models that support it |
| Chat | streamed |
| Media analysis | structured output with a strict schema; an incomplete answer is reported, not filled in |
| Images, voice, web search | not supported; shown as unavailable with the reason |

### Order of the pull requests

Requests, streams, errors and pause (#324, #325) → key, address and consent (#322) → catalog (#323) → model picker
(#328) → costs (#326) → all AI features and provenance (#327) → sign-in → qualification and help (#329, #330). OpenRouter
never becomes active by itself, and stored choices stay unchanged.

All automated tests use simulated answers. A sign-in and a request with a real key must be tried by hand.
