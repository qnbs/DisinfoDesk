import type { Language, MediaAnalysisResponse, MediaItem } from '../types';
import type { FactCheckReport } from './factCheckReport';
import { pickLocalized } from './localizedContent';

const isText = (entry: string | undefined): entry is string => Boolean(entry);

/** The report of a media item: curated data, and what the analysis adds to it. */
export function buildMediaReport(
  item: MediaItem,
  analysis: MediaAnalysisResponse | null,
  language: Language,
  t: (key: string) => string,
): FactCheckReport {
  const source = item.sourceUrl
    ? [{ title: `${item.title} ${t('mediaPage.detail.sourceLabel')}`, url: item.sourceUrl, sourceType: 'WEB', provenance: 'CURATED' as const }]
    : [];
  const tags = item.relatedTheoryTags.map((tag) => ({
    title: `${t('mediaPage.detail.archiveTag')}: ${tag}`,
    sourceType: 'INTERNAL',
    provenance: 'CURATED' as const,
  }));

  return {
    generatedAt: new Date().toISOString(),
    reportType: 'MEDIA',
    id: item.id,
    title: item.title,
    language,
    summary: pickLocalized(language, item.descriptionDe, item.descriptionEn),
    findings: [
      analysis?.predictiveProgramming,
      pickLocalized(language, item.factCheckNoteDe, item.factCheckNoteEn),
      pickLocalized(language, item.whyItSpreadsDe, item.whyItSpreadsEn),
    ].filter(isText),
    references: [...source, ...tags],
    disclaimer: pickLocalized(language, item.disclaimerDe, item.disclaimerEn),
    metadata: { mediaType: item.type, year: item.year, creator: item.creator, verdict: item.factCheckVerdict },
  };
}
