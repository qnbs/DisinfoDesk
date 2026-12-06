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
- **Prompt cache safety:** bump `PROMPT_VERSION` in `apps/web/services/prompts.ts` with every change to prompts, prompt-shaping helpers, or localized prompt inputs that can alter generated results, as required by the `prompts.ts` header comment.
- **Non-destructive Vault compatibility:** when renaming or replacing catalog/satire subject keys or adding provenance fields, preserve read compatibility for existing IndexedDB Vault records (e.g. legacy label maps and fallback resolvers) and cover them in unit tests.
