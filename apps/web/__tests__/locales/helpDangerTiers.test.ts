import { describe, it, expect } from 'vitest';
import { translations } from '../../locales/resources';
import { DangerLevel, DangerLevelEn } from '../../types/models';

const tiers = Object.keys(DangerLevelEn) as Array<keyof typeof DangerLevelEn>;

// Help must name the tiers the catalog shows (Harmless … Threat to Democracy),
// not a parallel scale, and must not present them as validated harm ratings.
describe('Help danger tiers', () => {
  it.each(tiers)('labels tier %s with the name the catalog displays', (tier) => {
    expect(translations.en.help.content.dangerProtocols[tier].label).toContain(DangerLevelEn[tier]);
    expect(translations.de.help.content.dangerProtocols[tier].label).toContain(DangerLevel[tier]);
  });

  it('explains in both languages that the tiers lack a documented method', () => {
    const faq = (locale: 'en' | 'de') =>
      translations[locale].help.content.faqItems.map((item) => item.a).join(' ');
    expect(faq('en')).toMatch(/without a documented method/);
    expect(faq('de')).toMatch(/ohne dokumentierte Methode/);
  });
});
