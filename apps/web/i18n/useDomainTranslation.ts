import { useTranslation } from 'react-i18next';
import type { translationNamespaces } from '../locales/resources';

export type TranslationNamespace = (typeof translationNamespaces)[number];

/** Scoped hook for domain JSON namespaces (`settings`, `nav`, …). */
export function useDomainTranslation(namespace: TranslationNamespace) {
  return useTranslation(namespace);
}
