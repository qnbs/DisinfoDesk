import { describe, it, expect } from 'vitest';
import {
  getStaticTheories,
  getCategoriesForLanguage,
  getDangerLevelsForLanguage,
  getDefaultCategory,
  getDefaultDangerLevel,
  getCriticalDangerLevels,
} from '../../utils/theoryCatalog';
import { Category, CategoryEn, DangerLevel, DangerLevelEn } from '../../types';

describe('theoryCatalog', () => {
  it('returns localized static theory arrays', () => {
    const de = getStaticTheories('de');
    const en = getStaticTheories('en');
    expect(de.length).toBeGreaterThan(0);
    expect(de.length).toBe(en.length);
    expect(de[0]?.title).not.toBe(en[0]?.title);
  });

  it('returns locale-specific category and danger enums', () => {
    expect(getCategoriesForLanguage('de')).toContain(Category.MODERN_MYTHS);
    expect(getCategoriesForLanguage('en')).toContain(CategoryEn.MODERN_MYTHS);
    expect(getDangerLevelsForLanguage('de')).toContain(DangerLevel.LOW);
    expect(getDangerLevelsForLanguage('en')).toContain(DangerLevelEn.LOW);
  });

  it('returns defaults for new theory drafts', () => {
    expect(getDefaultCategory('de')).toBe(Category.MODERN_MYTHS);
    expect(getDefaultCategory('en')).toBe(CategoryEn.MODERN_MYTHS);
    expect(getDefaultDangerLevel('de')).toBe(DangerLevel.LOW);
    expect(getDefaultDangerLevel('en')).toBe(DangerLevelEn.LOW);
  });

  it('includes critical danger levels from both locales', () => {
    expect(getCriticalDangerLevels()).toEqual([
      DangerLevel.HIGH,
      DangerLevel.EXTREME,
      DangerLevelEn.HIGH,
      DangerLevelEn.EXTREME,
    ]);
  });
});
