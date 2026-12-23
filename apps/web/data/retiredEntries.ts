import type { Language } from '../types';

/**
 * Catalog entries that the owner removed: jokes and celebrity legends, which the rule in `docs/CONTENT_SCHEMA.md` no
 * longer admits. The IDs are never given to another entry, because links, favorites and stored analyses still use them.
 * The titles stay, so that the app can say what an old link or a stored analysis was about.
 */
export const RETIRED_ENTRIES: Readonly<Record<string, Record<Language, string>>> = {
  t1: { de: 'Die flache Erde', en: 'Flat Earth' },
  t8: { de: 'Bielefeld-Verschwörung', en: 'Bielefeld Conspiracy' },
  t23: { de: 'Vögel sind nicht real', en: "Birds Aren't Real" },
  t27: { de: 'Paul is Dead', en: 'Paul is Dead' },
  t63: { de: 'Avril Lavigne Ersetzt', en: 'Avril Lavigne Replaced' },
  t72: { de: 'Walt Disney Kälteschlaf', en: 'Walt Disney Cryogenics' },
  t73: { de: 'Polybius (Arcade)', en: 'Polybius (Arcade Game)' },
};

export const retiredTitle = (id: string | undefined, language: Language): string | undefined =>
  id !== undefined && Object.hasOwn(RETIRED_ENTRIES, id) ? RETIRED_ENTRIES[id][language] : undefined;
