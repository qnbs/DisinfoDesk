import { describe, it, expect } from 'vitest';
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
});
