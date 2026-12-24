import type { Language, MediaItem, MediaSource } from '../types';

export const mediaTitle = (item: MediaItem, language: Language): string =>
  (language === 'de' && item.titleDe) || item.title;

/** Imported and older items have a single address without a title. */
export function mediaSources(item: MediaItem, label: string): readonly MediaSource[] {
  if (item.sources?.length) return item.sources;
  return item.sourceUrl ? [{ title: `${item.title} ${label}`, url: item.sourceUrl }] : [];
}

/** The sources of an item and the archive tags, for the dialog and the report. */
export function mediaReferences(item: MediaItem, t: (key: string) => string) {
  return [
    ...mediaSources(item, t('mediaPage.detail.sourceLabel')).map((source) => ({ ...source, sourceType: 'WEB', provenance: 'CURATED' as const })),
    ...item.relatedTheoryTags.map((tag) => ({
      title: `${t('mediaPage.detail.archiveTag')}: ${tag}`,
      sourceType: 'INTERNAL',
      provenance: 'CURATED' as const,
    })),
  ];
}

/** The most frequent complexity. Items that nobody has rated do not count. */
export function topComplexity(items: readonly MediaItem[]): string {
  const counts = new Map<string, number>();
  for (const { complexity } of items) if (complexity) counts.set(complexity, (counts.get(complexity) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '-';
}
