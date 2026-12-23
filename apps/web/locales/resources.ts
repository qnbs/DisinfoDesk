import type { Language } from '../types';

type JsonModule = { default: Record<string, unknown> };

function loadLocale(modules: Record<string, JsonModule>): Record<string, Record<string, unknown>> {
  const locale: Record<string, Record<string, unknown>> = {};
  for (const [path, mod] of Object.entries(modules)) {
    const ns = path.split('/').pop()?.replace('.json', '');
    if (ns) locale[ns] = mod.default;
  }
  return locale;
}

// Texts that only a lazily loaded page needs come with that page: see i18n/pages/. Everything here is part of
// the first download, in both languages.
const deModules = import.meta.glob<JsonModule>(['./de/*.json', '!./de/{help,satire,whatsNew}.json'], { eager: true });
const enModules = import.meta.glob<JsonModule>(['./en/*.json', '!./en/{help,satire,whatsNew}.json'], { eager: true });

export const translations = {
  de: loadLocale(deModules),
  en: loadLocale(enModules),
} as const;

export type TranslationLocale = (typeof translations)[Language];
export const translationNamespaces = Object.keys(translations.de).sort() as (keyof typeof translations.de)[];
