import { describe, it, expect } from 'vitest';
import {
  translate,
  buildDrVeritasSystemInstruction,
  buildDrVeritasLiveInstruction,
  promptLangLabel,
} from '../../i18n/translate';

describe('i18n translate helpers', () => {
  it('translate resolves keys for de and en', () => {
    expect(translate('common.close', {}, 'de')).toBeTruthy();
    expect(translate('common.close', {}, 'en')).toBeTruthy();
    expect(translate('common.close', {}, 'de')).not.toBe(translate('common.close', {}, 'en'));
  });

  it('buildDrVeritasSystemInstruction appends context when provided', () => {
    const withoutContext = buildDrVeritasSystemInstruction('de');
    const withContext = buildDrVeritasSystemInstruction('de', 'Theory: Flat Earth');
    expect(withContext.length).toBeGreaterThan(withoutContext.length);
    expect(withContext).toContain('Theory: Flat Earth');
  });

  it('buildDrVeritasLiveInstruction appends context when provided', () => {
    const withContext = buildDrVeritasLiveInstruction('en', 'Media: Zeitgeist');
    expect(withContext).toContain('Media: Zeitgeist');
  });

  it('promptLangLabel returns LLM-facing language label', () => {
    expect(promptLangLabel('de')).toBeTruthy();
    expect(promptLangLabel('en')).toBeTruthy();
  });
});
