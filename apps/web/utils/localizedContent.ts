import type { Language } from '../types';

/** Pick a bilingual static-data field (e.g. descriptionDe / descriptionEn). */
export function pickLocalized<T>(language: Language, de: T, en: T): T {
  return language === 'de' ? de : en;
}

/** Locale tag for `Intl` / `toLocaleDateString`. */
export function toLocaleTag(language: Language): 'de-DE' | 'en-US' {
  return language === 'de' ? 'de-DE' : 'en-US';
}
