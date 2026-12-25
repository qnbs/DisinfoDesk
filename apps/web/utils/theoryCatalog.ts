import { THEORIES_DE_FULL, THEORIES_EN_FULL } from '../data/enriched';
import {
  Category,
  CategoryEn,
  DangerLevel,
  DangerLevelEn,
  type Language,
  type Theory,
} from '../types';

/** Static theory corpus for the active UI language (pre-Redux / search helpers). */
export function getStaticTheories(language: Language): Theory[] {
  return language === 'de' ? THEORIES_DE_FULL : THEORIES_EN_FULL;
}

export function getCategoriesForLanguage(language: Language): string[] {
  return Object.values(language === 'de' ? Category : CategoryEn);
}

export function getDangerLevelsForLanguage(language: Language): string[] {
  return Object.values(language === 'de' ? DangerLevel : DangerLevelEn);
}

export function getDefaultCategory(language: Language): Category | CategoryEn {
  return language === 'de' ? Category.MODERN_MYTHS : CategoryEn.MODERN_MYTHS;
}

export function getDefaultDangerLevel(language: Language): DangerLevel | DangerLevelEn {
  return language === 'de' ? DangerLevel.LOW : DangerLevelEn.LOW;
}

/**
 * Unique, navigable catalog entries referenced by `theory.relatedIds`:
 * excludes self-links, duplicates, and unresolved or non-theory IDs.
 */
export function resolveLinkedTheories(theory: Theory, catalog: readonly Theory[]): Theory[] {
  const wanted = new Set((theory.relatedIds ?? []).filter((id) => id !== theory.id));
  if (wanted.size === 0) return [];
  return catalog.filter(({ id }) => wanted.has(id));
}

/** Count of unique, navigable catalog entries referenced by `theory.relatedIds`. */
export function countLinkedTheories(theory: Theory, catalogIds: ReadonlySet<string>): number {
  const seen = new Set<string>();
  for (const id of theory.relatedIds ?? []) {
    if (id !== theory.id && catalogIds.has(id)) seen.add(id);
  }
  return seen.size;
}
