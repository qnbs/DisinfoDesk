import i18n from './init';
import type { Language } from '../types';

type TranslateOptions = Record<string, string | number | undefined>;

/** Non-React i18n helper — pass `language` to override the active locale. */
export function translate(
  key: string,
  options?: TranslateOptions,
  language?: Language,
): string {
  return i18n.t(key, { ...options, lng: language }) as string;
}

/** LLM-facing language label (always English: "German" / "English"). */
export function promptLangLabel(language: Language): string {
  return translate(
    language === 'de' ? 'services.prompts.langGerman' : 'services.prompts.langEnglish',
    {},
    language,
  );
}
