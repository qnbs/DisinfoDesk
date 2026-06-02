import type { Language } from '../types';
import { translations, translationNamespaces } from '../locales/resources';

type LocaleBundle = Record<string, Record<string, unknown>>;

/** Per-namespace bundles plus merged `translation` tree for legacy flat keys. */
export function buildLanguageResources(locale: LocaleBundle): LocaleBundle {
  return {
    ...locale,
    translation: locale,
  };
}

export function buildI18nResources(): Record<Language, LocaleBundle> {
  return {
    de: buildLanguageResources(translations.de),
    en: buildLanguageResources(translations.en),
  };
}

export const i18nNamespaces = ['translation', ...translationNamespaces] as const;
