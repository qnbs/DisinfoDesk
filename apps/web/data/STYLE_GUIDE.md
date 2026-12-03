# DisinfoDesk Dataset Style Guide

These seven rules govern the tone of every entry in `data/` (theories, media items, author profiles). New contributions must follow them; existing entries are migrated incrementally — see the post-release tone-audit issue for the rolling backlog.

The goal is a single, consistent editorial voice: **describe disinformation accurately, document its evidence base, and treat readers as adults capable of forming their own conclusions.** Hostility toward people who hold conspiracy beliefs is not just rude — it makes the educational mission less effective by signalling that the dataset is partisan.

---

## Rule 1 — Describe, don't diagnose

State what the claim is and what the evidence base is. Do not attribute cognitive deficits to people who hold the belief.

**Forbidden vocabulary** when applied to believers:
"naive", "delusional", "dumb", "Dunning-Kruger case", "uneducated", "gullible".

**Allowed**: "The claim contradicts established findings in [field]." / "Held primarily in [community type]." / "Often grounded in distrust of [institution]."

**Before:** *"Classic Dunning-Kruger case with naive empiricist ideology."*
**After:** *"Adherents often appeal to direct sensory experience without accounting for effects (rotation, curvature, scale) that are not perceptible at human scale."*

---

## Rule 2 — Persistence is data, not pathology

A belief that survives refutation is a sociological fact worth describing. Don't editorialize the persistence; describe it.

**Before:** *"Persists despite meteorological enlightenment."*
**After:** *"Persists in online communities since [year], despite consistent meteorological refutation."*

---

## Rule 3 — Cite, don't editorialize

Every "false", "harmful", "debunked", or "dangerous" claim should anchor to a named source — a peer-reviewed paper, a recognized fact-check (Snopes, AFP, dpa-faktencheck, BBC Verify, Bellingcat), or a primary document. Adjectives without citations read as opinion.

**Before:** *"This crude claim was thoroughly debunked."*
**After:** *"Refuted by [Source Name, Year] — link or DOI."*

---

## Rule 4 — Equivalent register EN/DE

Each entry exists in both English and German. The two language versions must read at the same temperature. Sarcasm in one language and clinical tone in the other is a defect — pick one register per entry and apply consistently.

When in doubt, default to clinical-neutral. Sarcasm has no place here.

---

## Rule 5 — Quote rather than paraphrase hostile claims

When a theory itself contains targeted hostility against a group, briefly quote a primary source and label it ("the claim alleges that…", "proponents assert…"). Do not paraphrase the hostile content in our own editorial voice — that risks amplifying it.

The goal is to describe the claim's structure for educational purposes, not to restate it as our own assertion.

---

## Rule 6 — Separate harm assessment from belief assessment

Two different judgments should not be mixed:

- **Harm assessment:** "Belief X correlates with [documented behavior, citation]." This is descriptive and citeable.
- **Belief assessment:** "People who believe X are [adjective]." This is editorializing and not in scope.

The first is an empirical claim about consequences; the second is a moral judgment about people. Keep them separate. Document the first with citations; avoid the second entirely.

---

## Rule 7 — Plain prose. No rhetorical questions, no scare quotes

- Don't ask the reader rhetorical questions ("But is this really true?"). Just state what you know.
- Don't put scare quotes around the theory's own terms (`"truth"`, `"research"`). It's passive editorializing — let the surrounding context do the work.
- Don't use exclamation marks or all-caps for emphasis. The dataset is a reference, not commentary.

---

## How to apply

When writing a new entry or rewriting an existing one:

1. State the claim itself (one sentence).
2. State the origin (year, person/community).
3. State the evidence base — what does mainstream consensus say, with at least one citation.
4. Document the persistence — where, since when, why it spreads (without diagnosing).
5. If the entry has direct harm associations, describe the harm with citations.

That's the template. The same prose, neutral and sourced, in both EN and DE.

---

## Reporting violations

Existing entries that violate any rule above should be reported via the **Bias / tone report** issue template. Provide the entry id, the problematic sentence(s), a suggested rewrite, and which rule applies. See [`.github/ISSUE_TEMPLATE/bias_report.yml`](../../../.github/ISSUE_TEMPLATE/bias_report.yml).

PRs that rewrite entries to comply with this guide are welcome and should reference the rule(s) addressed in the commit message.
