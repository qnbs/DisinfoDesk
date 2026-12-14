import { LANGUAGE_PREFERENCE_KEY } from '../config/storageNames';
import type { Language } from '../types';
import { readItem } from './safeStorage';

/** Canonical primary, default, and fallback language for DisinfoDesk (#225). */
export const DEFAULT_LANGUAGE: Language = 'en';

export const DOCUMENT_TITLES: Readonly<Record<Language, string>> = {
  en: 'DisinfoDesk: The Encyclopedia',
  de: 'DisinfoDesk: Das Lexikon',
};

/** Parse a BCP-47 tag or stored preference into a supported runtime locale. */
export function parseSupportedLanguage(raw: unknown): Language | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'en' || normalized.startsWith('en-')) return 'en';
  if (normalized === 'de' || normalized.startsWith('de-')) return 'de';
  return null;
}

/** Resolve the first supported browser/system locale, falling back to canonical English. */
export function resolveBrowserLanguage(
  browserLanguages?: readonly string[],
  browserLanguage?: string,
): Language {
  const candidates = browserLanguages && browserLanguages.length > 0
    ? browserLanguages
    : browserLanguage
      ? [browserLanguage]
      : [];

  for (const tag of candidates) {
    const parsed = parseSupportedLanguage(tag);
    if (parsed) return parsed;
  }
  return DEFAULT_LANGUAGE;
}

export interface LanguageResolutionInput {
  readonly storedPreference?: string | null;
  readonly browserLanguages?: readonly string[];
  readonly browserLanguage?: string;
}

function readStoredLanguagePreference(input?: LanguageResolutionInput): string | null | undefined {
  if (input && 'storedPreference' in input) return input.storedPreference;
  return readItem(LANGUAGE_PREFERENCE_KEY);
}

function readNavigatorLocales(input?: LanguageResolutionInput): {
  languages?: readonly string[];
  language?: string;
} {
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  return {
    languages: input?.browserLanguages ?? nav?.languages,
    language: input?.browserLanguage ?? nav?.language,
  };
}

/**
 * Resolve runtime language using the canonical precedence (#225):
 * 1. Explicit persisted user preference (`disinfodesk:language-preference`)
 * 2. First supported browser/system locale (`de` / `en`)
 * 3. Canonical fallback (`en`)
 */
export function resolveInitialLanguage(input?: LanguageResolutionInput): Language {
  const explicit = parseSupportedLanguage(readStoredLanguagePreference(input));
  if (explicit) return explicit;

  const { languages, language } = readNavigatorLocales(input);
  return resolveBrowserLanguage(languages, language);
}

export function getDocumentTitle(language: Language): string {
  return DOCUMENT_TITLES[language] ?? DOCUMENT_TITLES[DEFAULT_LANGUAGE];
}
