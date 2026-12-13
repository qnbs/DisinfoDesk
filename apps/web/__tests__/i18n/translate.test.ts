import { describe, it, expect } from 'vitest';
import i18n from '../../i18n/init';
import {
  translate,
  promptLangLabel,
} from '../../i18n/translate';

describe('i18n translate helpers', () => {
  it('translate resolves keys for de and en', () => {
    expect(translate('common.close', {}, 'de')).toBeTruthy();
    expect(translate('common.close', {}, 'en')).toBeTruthy();
    expect(translate('common.close', {}, 'de')).not.toBe(translate('common.close', {}, 'en'));
  });

  it('promptLangLabel returns LLM-facing language label', () => {
    expect(promptLangLabel('de')).toBeTruthy();
    expect(promptLangLabel('en')).toBeTruthy();
  });

  it('interpolates variables without double-interpolating placeholders inside user values (#234)', () => {
    const rendered = translate(
      'authors.networkOpenProfile',
      { name: '{{injected}} / A & B', injected: 'LEAKED' },
      'en',
    );
    expect(rendered).toContain('{{injected}} / A & B');
    expect(rendered).not.toContain('LEAKED');
  });

  it('switches between de and en and rejects unsafe language codes in i18next v27 (#234)', async () => {
    const initial = i18n.language;
    try {
      await i18n.changeLanguage('en');
      expect(i18n.language).toBe('en');
      await i18n.changeLanguage('de');
      expect(i18n.language).toBe('de');

      await i18n.changeLanguage('"><img src=x onerror=alert(1)>');
      expect(i18n.language).not.toContain('<img');
      expect(i18n.language).toBe('de');
    } finally {
      await i18n.changeLanguage(initial);
    }
  });
});
