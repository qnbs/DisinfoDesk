import type { Language, MediaItem, MediaSource } from '../types';

export const mediaTitle = (item: MediaItem, language: Language): string =>
  (language === 'de' && item.titleDe) || item.title;

/** Imported and older items have a single address without a title. */
export function mediaSources(item: MediaItem, label: string): readonly MediaSource[] {
  if (item.sources?.length) return item.sources;
  return item.sourceUrl ? [{ title: `${item.title} ${label}`, url: item.sourceUrl }] : [];
}
