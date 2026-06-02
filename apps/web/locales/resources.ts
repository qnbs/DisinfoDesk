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

const deModules = import.meta.glob<JsonModule>('./de/*.json', { eager: true });
const enModules = import.meta.glob<JsonModule>('./en/*.json', { eager: true });

export const translations = {
  de: loadLocale(deModules),
  en: loadLocale(enModules),
} as const;

export type TranslationLocale = (typeof translations)[Language];
export const translationNamespaces = Object.keys(translations.de).sort() as (keyof typeof translations.de)[];
