import { describe, it, expect } from 'vitest';
import { translations as startTexts, translationNamespaces } from '../../locales/resources';

// Every file, also those that come with a lazily loaded page.
const files = import.meta.glob<Record<string, unknown>>('../../locales/{de,en}/*.json', { eager: true, import: 'default' });
const textsOf = (language: string) => Object.fromEntries(Object.entries(files)
  .filter(([path]) => path.includes(`/${language}/`))
  .map(([path, texts]) => [path.split('/').pop()!.replace('.json', ''), texts]));
const translations = { de: textsOf('de'), en: textsOf('en') };
const PAGE_NAMESPACES = ['help', 'satire', 'whatsNew'];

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

  it('leaves only the texts of lazy pages out of the start', () => {
    const start = [...translationNamespaces] as string[];
    expect([...start, ...PAGE_NAMESPACES].sort()).toEqual(Object.keys(translations.de).sort());
    expect(Object.keys(startTexts.en).sort()).toEqual([...start].sort());
  });
});
