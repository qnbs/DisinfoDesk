# Evidence and editorial method

DisinfoDesk examines conspiracy narratives, disinformation and their portrayal in media.
Start with a specific claim and its source. Ask what would support, disconfirm or qualify
the claim. Trace quotations to their original context and check whether apparently separate
sources rely on the same account. Record uncertainty, missing evidence and credible competing
explanations. The [dataset style guide](../apps/web/data/STYLE_GUIDE.md) governs editorial wording.

## What the app presents

| Material | How to read it |
| --- | --- |
| Archive, Author Library and Media catalog | Editorial records with uneven source coverage. A date or status on a source describes that citation or entry, while independent review of the corpus is in progress. |
| Catalog references | A source may document a claim's circulation, supply primary evidence or offer an interpretation. Read the note and the original source to see what the reference supports. Bibliographic fields and the optional check date are defined in the [content schema](CONTENT_SCHEMA.md). |
| Consequential narratives and the catalog globe | Editorial classifications, counts, broad locations and curated links. Catalog danger levels, from *Harmless* to *Threat to Democracy*, are the authors' estimates of spread and reach. They lack a documented grading method and are not validated harm ratings. A line on the globe represents a catalog relationship. |
| AI-assisted analysis | Prompts ask about supporting and contrary evidence and uncertainty. Where displayed, provider, model and prompt-version markers identify how output was produced. Check returned citations and claims against the source. |
| Virality Simulator | An educational analogy for exploring the effect of parameters in a synthetic network. Its values are illustrations of the model's assumptions. |
| Generator and AI-created images | Fictional artifacts and illustrations. Treat them as examples of framing, genre and rhetoric. |

Use the [scientific and epistemic integrity programme](https://github.com/qnbs/DisinfoDesk/issues/135)
for the status of independent review. The evidence rubric and claim-level provenance work are tracked in
[#145](https://github.com/qnbs/DisinfoDesk/issues/145) and [#153](https://github.com/qnbs/DisinfoDesk/issues/153).

## Corrections and citations

For a correction, include the record ID, language, release tag or commit, the disputed passage, and
the source that supports the correction. Keep sensitive details out of public reports.
[Support and private reporting options](../SUPPORT.md)

When citing an analysis, cite each underlying source and record the edition of DisinfoDesk you used.
The [software citation record](../CITATION.cff) describes the project. Quote generated material with
its provenance and verify factual assertions independently.
