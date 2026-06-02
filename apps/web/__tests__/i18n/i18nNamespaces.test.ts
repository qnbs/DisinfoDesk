import { describe, it, expect } from 'vitest';
import i18n from '../../i18n/init';
import { translationNamespaces } from '../../locales/resources';
import { i18nNamespaces } from '../../i18n/buildResources';

describe('i18n namespace registration', () => {
  it('registers per-domain namespaces and merged translation tree', () => {
    expect(i18nNamespaces).toContain('translation');
    for (const ns of translationNamespaces) {
      expect(i18nNamespaces).toContain(ns);
    }
  });

  it('resolves flat legacy keys via translation namespace', () => {
    expect(i18n.t('settings.headerTitle', { lng: 'de' })).toBeTruthy();
    expect(i18n.t('settings.headerTitle', { lng: 'en' })).toBeTruthy();
  });

  it('resolves scoped keys via domain namespace', () => {
    expect(i18n.t('headerTitle', { lng: 'de', ns: 'settings' })).toBeTruthy();
    expect(i18n.t('dashboard', { lng: 'de', ns: 'nav' })).toBeTruthy();
  });
});
