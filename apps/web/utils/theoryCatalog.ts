import { THEORIES_DE_FULL, THEORIES_EN_FULL } from '../constants';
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

/** Matches critical narratives in either locale (category strings differ by language). */
export function getCriticalDangerLevels(): string[] {
  return [DangerLevel.HIGH, DangerLevel.EXTREME, DangerLevelEn.HIGH, DangerLevelEn.EXTREME];
}
