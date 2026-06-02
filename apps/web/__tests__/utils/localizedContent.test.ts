import { describe, it, expect } from 'vitest';
import { pickLocalized, toLocaleTag } from '../../utils/localizedContent';

describe('localizedContent', () => {
  it('pickLocalized returns German or English value', () => {
    expect(pickLocalized('de', 'Hallo', 'Hello')).toBe('Hallo');
    expect(pickLocalized('en', 'Hallo', 'Hello')).toBe('Hello');
  });

  it('toLocaleTag maps language to Intl locale tag', () => {
    expect(toLocaleTag('de')).toBe('de-DE');
    expect(toLocaleTag('en')).toBe('en-US');
  });
});
