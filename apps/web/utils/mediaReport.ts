import type { Language, MediaAnalysisResponse, MediaItem } from '../types';
import type { FactCheckReport } from './factCheckReport';
import { pickLocalized } from './localizedContent';
import { mediaSources, mediaTitle } from './mediaItems';

const isText = (entry: string | undefined): entry is string => Boolean(entry);

/** The report of a media item: curated data, and what the analysis adds to it. */
export function buildMediaReport(
  item: MediaItem,
  analysis: MediaAnalysisResponse | null,
  language: Language,
  t: (key: string) => string,
): FactCheckReport {
  const sources = mediaSources(item, t('mediaPage.detail.sourceLabel'))
    .map((source) => ({ ...source, sourceType: 'WEB', provenance: 'CURATED' as const }));
  const tags = item.relatedTheoryTags.map((tag) => ({
    title: `${t('mediaPage.detail.archiveTag')}: ${tag}`,
    sourceType: 'INTERNAL',
    provenance: 'CURATED' as const,
  }));

  return {
    generatedAt: new Date().toISOString(),
    reportType: 'MEDIA',
    id: item.id,
    title: mediaTitle(item, language),
    language,
    summary: pickLocalized(language, item.descriptionDe, item.descriptionEn),
    findings: [
      item.contextOnly ? t('mediaPage.context.long') : undefined,
      analysis?.predictiveProgramming,
      pickLocalized(language, item.factCheckNoteDe, item.factCheckNoteEn),
      pickLocalized(language, item.whyItSpreadsDe, item.whyItSpreadsEn),
    ].filter(isText),
    references: [...sources, ...tags],
    disclaimer: pickLocalized(language, item.disclaimerDe, item.disclaimerEn),
    metadata: { mediaType: item.type, year: item.year, creator: item.creator, verdict: item.factCheckVerdict },
  };
}
