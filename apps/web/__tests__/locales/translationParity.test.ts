import { describe, it, expect } from 'vitest';
import { translations } from '../../locales/resources';

function collectKeys(obj: unknown, prefix = ''): string[] {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    return prefix ? [prefix] : [];
  }
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...collectKeys(value, path));
    } else {
      keys.push(path);
    }
  }
  return keys;
}

describe('locale JSON parity', () => {
  it('de and en expose the same translation key paths', () => {
    const deKeys = collectKeys(translations.de).sort();
    const enKeys = collectKeys(translations.en).sort();
    expect(deKeys).toEqual(enKeys);
  });

  it('loads expected namespaces from JSON', () => {
    expect(Object.keys(translations.de).sort()).toEqual(
      [
        'a11y',
        'analyses',
        'authors',
        'chat',
        'common',
        'dangerPage',
        'dashboard',
        'detail',
        'editor',
        'factCheck',
        'help',
        'layout',
        'list',
        'mediaPage',
        'nav',
        'onboarding',
        'privacy',
        'satire',
        'search',
        'settings',
        'vault',
        'viralPage',
        'whatsNew',
      ].sort()
    );
  });
});
