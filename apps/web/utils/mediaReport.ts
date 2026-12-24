import type { Language, MediaAnalysisResponse, MediaItem } from '../types';
import type { FactCheckReport } from './factCheckReport';
import { pickLocalized } from './localizedContent';
import { mediaReferences, mediaTitle } from './mediaItems';

const isText = (entry: string | undefined): entry is string => Boolean(entry);

/** The report of a media item: curated data, and what the analysis adds to it. */
export function buildMediaReport(
  item: MediaItem,
  analysis: MediaAnalysisResponse | null,
  language: Language,
  t: (key: string) => string,
): FactCheckReport {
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
    references: mediaReferences(item, t),
    disclaimer: pickLocalized(language, item.disclaimerDe, item.disclaimerEn),
    metadata: { mediaType: item.type, year: item.year, creator: item.creator, verdict: item.factCheckVerdict },
  };
}
