---
name: disinfodesk-scientific-editorial
description: Maintain scientific integrity, verifiable citations, respectful editorial tone, bilingual DE/EN parity, and non-destructive Vault data compatibility in DisinfoDesk content, prompts, and localization. Use when editing catalog data, rhetoric/media-literacy references, prompts, or DE/EN locale JSON files. Do not use for pure CSS, build, or CI changes.
---

# DisinfoDesk Scientific Integrity, Editorial Tone & Localization

Use this skill when authoring or refining catalog entries (`apps/web/data/`), media-literacy explanations, AI prompts (`apps/web/services/prompts.ts`), or bilingual UI strings (`apps/web/locales/{de,en}/*.json`). Authoritative references live in `docs/METHODOLOGY.md`, `apps/web/data/STYLE_GUIDE.md`, `docs/CONTENT_SCHEMA.md`, and `docs/I18N_MIGRATION.md`.

## 1. Epistemic & Source Discipline

- **Separate material types explicitly** (`docs/METHODOLOGY.md`):
  - *Primary/peer-reviewed evidence* vs. *editorial reach estimates* (e.g. catalog danger levels are author estimates, not validated harm ratings) vs. *educational simulations* (Virality Simulator) vs. *fictional satire artifacts* (Generator).
- **Never fabricate citations, DOIs, URLs, statistics, or quotes.** Only cite verifiable sources permitted by `docs/CONTENT_SCHEMA.md` (including scholarly/peer-reviewed works, primary documents, recognized fact-checks, media-literacy publications, and verifiable journalism).
- **Qualitative evidence rubric & pluralistic discovery symmetry (`#145`, `#400`, `#401`):**
  - Use qualitative evidence postures (`apps/web/utils/evidenceRubric.ts`) with zero uncalibrated confidence percentages; require at least two directional references in the same direction (`supports` or `refutes`) for `CONVERGENT_EVIDENCE`, preserve `absenceIsNotFalsity: true`, and scope every reference explicitly (`claimScopeDe`/`claimScopeEn`, `limitationsDe`/`limitationsEn`).
  - Keep discovery registers (`apps/web/data/researchLandscape.ts`, `isDiscoveryOnly: true`) strictly separated from verified bibliographies, with symmetrical DE/EN caution notes and zero automatic external requests.
- **Keep heuristic text inspection transparent:** when surfacing rule-based rhetoric or framing cues, clearly distinguish user-selected parameters from surface text cues and never present keyword heuristics as truth verdicts.

## 2. Editorial Tone (`apps/web/data/STYLE_GUIDE.md`)

Apply all seven style-guide rules to catalog entries and explanatory copy:

1. **Describe, don't diagnose:** avoid insulting or pathologizing believers (no forbidden labels such as "naive", "delusional", "dumb", "Dunning-Kruger case", "uneducated", "gullible").
2. **Persistence is data, not pathology:** describe persistence neutrally with dates and communities.
3. **Cite, don't editorialize:** anchor factual assessments to named verifiable sources.
4. **Equivalent DE/EN register:** English and German entries must match in factual precision and tone.
5. **Quote rather than paraphrase hostile claims:** attribute clearly without adopting hostile phrasing in editorial voice.
6. **Separate harm assessment from belief assessment:** document empirical harm separately from moral commentary.
7. **Plain prose:** avoid rhetorical questions, scare quotes, and exclamation marks in reference prose.

## 3. Language Policy & Localization Parity

- **Repository artifacts are English-only:** code comments, docs, commits, PRs, issues, review replies, and skills must be written in professional English (`AGENTS.md`).
- **Application UI & catalog are bilingual DE/EN:**
  - For UI strings, update both `apps/web/locales/en/<ns>.json` and `apps/web/locales/de/<ns>.json` together and verify with `apps/web/__tests__/locales/translationParity.test.ts` (which checks locale JSON keys only).
  - For catalog entries in `apps/web/data/` (parallel DE/EN arrays and bilingual fields), update and compare the corresponding German and English entries together so catalog parity never drifts silently.
- **Prompt hygiene & cache safety (`#148`–`#152`):** route every user-supplied or catalog text input (including `mediaPrompt` title/type and `satirePrompt` archetype) through `wrapUserContent`, clamp/validate numeric parameters, and bump `PROMPT_VERSION` in `apps/web/services/prompts.ts` with every change that can alter generated results. Always distinguish deterministic prompt-boundary regression coverage from demonstrated model-level injection resistance — delimiter escaping and regex detection are input hygiene, not a guarantee of semantic instruction isolation.
- **Greenfield modernization & current data integrity (`#208`–`#211`, `#302`):** prioritize clean current data contracts, honest metadata, and maintainable schemas over unnecessary historical compatibility adapters, while never silently corrupting local data, fabricating metadata, or mutating already published releases/tags.
