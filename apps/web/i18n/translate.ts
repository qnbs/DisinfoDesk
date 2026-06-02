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

export function buildDrVeritasSystemInstruction(
  language: Language,
  contextBrief?: string,
): string {
  const base = translate('services.prompts.drVeritasSystem', {}, language);
  if (!contextBrief) return base;
  return `${base}\n\n${translate('services.prompts.contextPackage', { contextBrief }, language)}`;
}

export function buildDrVeritasLiveInstruction(
  language: Language,
  contextBrief?: string,
): string {
  const base = translate('services.prompts.drVeritasLive', {}, language);
  if (!contextBrief) return base;
  return `${base}\n\n${translate('services.prompts.contextPackage', { contextBrief }, language)}`;
}

/** LLM-facing language label (always English: "German" / "English"). */
export function promptLangLabel(language: Language): string {
  return translate(
    language === 'de' ? 'services.prompts.langGerman' : 'services.prompts.langEnglish',
    {},
    language,
  );
}
