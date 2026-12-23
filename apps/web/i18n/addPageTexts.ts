import type { Language } from '../types';
import i18n from './init';

/**
 * Registers the texts of a lazily loaded page, both as a namespace and in the merged `translation` tree.
 * Runs when the module of the page is evaluated, so the texts are there before it renders.
 */
export function addPageTexts(namespace: string, texts: Record<Language, object>): void {
  for (const [language, bundle] of Object.entries(texts)) {
    i18n.addResourceBundle(language, namespace, bundle);
    i18n.addResourceBundle(language, 'translation', { [namespace]: bundle }, true);
  }
}
