import { describe, it, expect } from 'vitest';
import { buildLanguageResources, buildI18nResources, i18nNamespaces } from '../../i18n/buildResources';
import { translationNamespaces } from '../../locales/resources';

describe('buildResources', () => {
  it('buildLanguageResources mirrors locale under translation namespace', () => {
    const locale = { settings: { headerTitle: 'SYS' }, nav: { dashboard: 'Dash' } };
    const built = buildLanguageResources(locale);
    expect(built.settings).toEqual(locale.settings);
    expect(built.translation).toBe(locale);
  });

  it('buildI18nResources includes de and en bundles', () => {
    const resources = buildI18nResources();
    expect(resources.de.translation).toBeDefined();
    expect(resources.en.translation).toBeDefined();
    expect(resources.de.settings).toBeDefined();
    expect(resources.en.settings).toBeDefined();
  });

  it('i18nNamespaces lists translation plus all JSON domains', () => {
    expect(i18nNamespaces[0]).toBe('translation');
    for (const ns of translationNamespaces) {
      expect(i18nNamespaces).toContain(ns);
    }
  });
});
