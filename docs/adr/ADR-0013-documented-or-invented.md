# ADR-0013: "Documented or Invented?" — Claim-Level Assessment, Entry Types & Harm Separation

- **Status:** Accepted
- **Date:** 2026-12-25
- **Issues:** `#569` (order of work), `#145` (evidence & uncertainty rubric), `#146` (harm & accountability model), `#153` (claim-level provenance & verification)

## 1. Context & Problem Statement

DisinfoDesk catalogs both unfounded conspiracy narratives (e.g., Chemtrails) and topics connected to historically documented covert operations or unresolved official inquiries (e.g., MK-Ultra, Remote Viewing / Star Gate, the JFK assassination). Previously, three structural flaws limited honesty and accuracy:

1. **Topic-level conflation:** Curated references were aggregated across an entire catalog entry rather than per individual claim. Consequently, an entry with a documented historical core (e.g., that a covert government program existed) and a refuted embellishment (e.g., unproven supernatural or sweeping pop-culture claims) was collapsed into a single `COMPETING_EVIDENCE` posture.
2. **Directionless convergence:** `evaluateTheoryEvidence()` treated two `supports` sources and two `refutes` sources identically as `CONVERGENT_EVIDENCE`, hiding whether the checked evidence supported or contradicted the claim.
3. **Harm vs. reach conflation:** Every entry carried a mandatory `dangerLevel` (`Low`–`Extreme`), originally representing narrative reach or threat of misinformation. Real, documented conspiracies (such as MK-Ultra) are not "dangerous misinformation narratives" and do not belong under "Threats" (`DangerousNarratives`), nor should an absent `dangerLevel` ever render as "harmless" or cause runtime crashes.

## 2. Core Principles

1. **Assess single claims, never whole topics or believers.** Real conspiracies are presented as documented; false claims are presented as refuted; mixed cases separate documented cores from refuted or unsupported embellishments.
2. **No numeric truth scores or percentages.** Assessments use qualitative categories backed by opened sources, explicit scope, check dates, and stated revision triggers.
3. **Archive precedence over AI.** Checked catalog assessments always take precedence over AI-generated analyses. If an AI output diverges from the checked archive, both are shown side by side with an explicit notice; AI outputs never overwrite archive results.
4. **Absence of sources never implies falsity.** Unassessed claims default to `pending`, displayed neutrally and never as `refuted`.
5. **Accessible without color.** Every assessment result and directional posture uses distinct wording, structure, and iconography so status never depends on color alone.
6. **Backward compatibility.** All new schema fields are additive and optional. Upgrades and imports from DisinfoDesk `v2.3.x` preserve all user data (entries, analyses, notes, chats, favorites) without loss.

## 3. Data Model Decisions

### 3.1 Claim-Level Assessments (`#153`)

An entry may carry `assessedClaims?: TheoryClaim[]` (target: 2 to 6 claims per assessed entry; named `assessedClaims` rather than `claims` to avoid colliding with `TheoryDetail.claims?: string[]` in stored AI analyses, following the same pattern as `references` vs. `TheoryDetail.sources`). Each claim contains:

- `id`: stable identifier unique within the entry (e.g., `t15-c1`), identical across German and English.
- `textDe` / `textEn`: concise single factual statement in German and English.
- `role`: `'core' | 'embellishment'`.
- `result`: `'documented' | 'disputed' | 'unsupported' | 'refuted' | 'untestable' | 'pending'` (default start value: `'pending'`).
- `sources`: array of claim-scoped references (`TheorySource[]`) with explicit `claimRelation` (`supports`, `refutes`, `contextualizes`, `documents_narrative`, `lead`) and optional scope/limitations.
- `reasonDe` / `reasonEn`: brief factual justification matching the cited sources.
- `checkedOn`: ISO date (`YYYY-MM-DD`) when the claim and sources were last verified.
- `wouldChangeDe` / `wouldChangeEn`: concrete condition that would revise the result.
- `searchNoteDe` / `searchNoteEn` (required when `result === 'unsupported'`): brief record of what reliable sources were searched without finding support.

| Result | Mandatory Condition |
| --- | --- |
| `documented` | Archival files, court ruling, official inquiry, or admission plus an independent second source: **at least two distinct publishers, and at least one source of kind `primary` or `official`** (enforced by automated schema test). |
| `disputed` | Serious, independent sources reach conflicting conclusions on this specific claim. |
| `unsupported` | Searched in reliable sources with no verifiable support found; the search is explicitly noted. |
| `refuted` | Reliable sources directly contradict this specific claim. |
| `untestable` | Metaphysical belief, value judgment, or unfalsifiable interpretation that cannot be empirically checked. |
| `pending` | Default unassessed state; rendered neutrally, never as `refuted`. |

### 3.2 Entry Types (Additive Editorial Classification)

An entry may carry an additive `entryType?: TheoryEntryType`:

- `documented_case`: Real, historically documented covert operation or conspiracy (core claims `documented`). Collected under a dedicated "Documented conspiracies" entrance.
- `true_core`: Documented historical kernel accompanied by unsupported or refuted embellishments.
- `open_question`: Genuine documented evidence gaps or conflicting serious inquiries remain unresolved on a core claim.
- `without_evidence`: Core claims lack reliable evidence or are directly refuted.
- `belief_and_worldview`: Primarily religious, esoteric, or metaphysical worldview whose core claims are untestable.
- `legend`: Folklore, urban legend, or cryptozoological tale without documented conspiratorial intent.

`entryType` is an editorial statement checked for consistency against the entry's `claims`, never computed as a numeric score, and adds context without replacing the existing topic `category`.

### 3.3 Harm & Accountability Separation (`#146`)

- `dangerLevel` becomes optional (`dangerLevel?: string`) across `Theory`, `TheorySchema`, and `TheoryV2Schema` (`apps/web/services/aiValidationSchemas.ts`).
- Entries with `entryType === 'documented_case'` omit `dangerLevel` and are excluded from the "Threats" (`DangerousNarratives`) deck and severe-threat counters.
- Instead, documented cases may carry `documentedHarm?: DocumentedHarm`, recording with sources:
  - `harmedDe` / `harmedEn`: who was harmed,
  - `responsibleDe` / `responsibleEn`: who was responsible,
  - `outcomeDe` / `outcomeEn`: what inquiries, rulings, or reforms followed,
  - `sources`: verifiable references backing these facts.
- Across all UI views (`TheoryList`, `TheoryDetail`, `Dashboard`, `archiveStats`, `DangerousNarratives`, exports/imports), an absent `dangerLevel` never throws and never renders as "Low" / "harmless".

### 3.4 Directional & Per-Claim Evidence Profile (`#145`)

`evaluateTheoryEvidence()` is extended to:

1. **Preserve direction:** Separate `CONVERGENT_SUPPORT` (two or more supporting sources without contradiction) from `CONVERGENT_REFUTATION` (two or more refuting sources without contradiction), and expose directional labels for single directional sources (`SINGLE_SUPPORT`, `SINGLE_REFUTATION` or explicit direction metadata).
2. **Evaluate per claim when claims exist:** Each claim computes its own directional evidence profile. An entry with a `documented` core claim and a `refuted` embellishment claim reports separated per-claim outcomes rather than collapsing into `COMPETING_EVIDENCE`.

## 4. Phased Delivery & Owner Gates

Per `#569`, rollout proceeds in small, reviewable pull requests:

1. **6.1 (this ADR):** Record architecture and invariants for `#145`, `#146`, `#153`.
2. **6.2:** Additive, optional TypeScript types, Zod schemas, validation helpers, and `dangerLevel`-optional safety with `v2.3.x` compatibility tests.
3. **6.3:** Directional and per-claim `evaluateTheoryEvidence()` + accessible DE/EN UI components.
4. **6.4:** Four complete worked examples (**MK-Ultra**, **Remote Viewing**, **JFK**, **Chemtrails**) presented with screenshots for owner review before further catalog rollout.
5. **6.5–6.9 (after owner sign-off):** Archive/search/dashboard/export integration, AI/chat precedence notices, "Documented conspiracies" entrance and further documented cases, learning page, and gradual review of the 69 core catalog entries.

## 5. Verification Invariants by Delivery Phase

Automated tests enforce each invariant in the phase that introduces it (and must keep passing in every subsequent phase):

- **Step 6.2 (model, schema & rules):**
  - Every `documented` claim passes the schema test requiring `>= 2` distinct publishers and `>= 1` `primary` or `official` supporting source; `unsupported` claims require German and English search notes; omitted results default to `pending`.
  - A missing `dangerLevel` never crashes any component, selector, or validator (`TheorySchema`, `TheoryV2Schema`), never renders as "harmless" / "low", and `documented_case` entries are excluded from "Threats".
  - Stored and exported `v2.3.x` payloads load cleanly without data loss.
- **Step 6.3 (evidence profile & claim UI):**
  - Two supporting sources evaluate as supporting (`support`), two refuting sources as contradicting (`contradict`), replacing the pre-6.3 directionless `CONVERGENT_EVIDENCE` output.
  - A `documented` core claim combined with a `refuted` embellishment claim does not evaluate as `COMPETING_EVIDENCE`.
  - Every claim result and directional posture is distinguishable without relying on color alone.
- **Step 6.4 (four worked examples):**
  - German and English datasets expose identical `assessedClaims` IDs, roles, results, and `entryType` values across all assessed entries.
