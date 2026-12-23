/** Every source of the catalog was read and says what its note claims, in both languages (#368). */
import { describe, expect, it } from 'vitest';
import { CATALOG_REFERENCES, sourcesOf } from '@/data/references';
import { SOURCED_ENTRY_IDS } from '@/data/sourcedEntries';
import { TheorySourceSchema } from '@/services/aiValidationSchemas';
import { getStaticTheories } from '@/utils/theoryCatalog';

const KINDS = ['primary', 'official', 'scholarly', 'journalism', 'reference'];
const entries = Object.entries(CATALOG_REFERENCES).flatMap(([id, sources]) => sources.map((source) => [id, source] as const));

describe('catalog references', () => {
  it('belong to entries of the catalog, in both languages', () => {
    for (const id of Object.keys(CATALOG_REFERENCES)) {
      for (const language of ['de', 'en'] as const) {
        const entry = getStaticTheories(language).find((theory) => theory.id === id);
        expect(entry && sourcesOf(entry), `${id} (${language})`).toEqual(CATALOG_REFERENCES[id]);
        // The texts must not be part of the data that every start loads.
        expect(entry?.references, `${id} (${language})`).toBeUndefined();
      }
    }
  });

  it('are counted at the start without loading them', () => {
    expect([...SOURCED_ENTRY_IDS].sort()).toEqual(Object.keys(CATALOG_REFERENCES).sort());
  });

  it.each(entries.map(([id, source]) => [`${id}: ${source.titleEn.slice(0, 40)}`, source] as const))('%s is complete and was read', (_, source) => {
    expect(new URL(source.url).protocol).toBe('https:');
    expect(KINDS).toContain(source.kind);
    expect(source.titleDe.trim()).not.toBe('');
    expect(source.titleEn.trim()).not.toBe('');
    expect(source.noteDe?.length ?? 0).toBeGreaterThan(40);
    expect(source.noteEn?.length ?? 0).toBeGreaterThan(40);
    expect(source.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // A real calendar day, not only its shape (2026-99-99 would break the page).
    expect(new Date(source.checkedOn ?? '').toISOString().slice(0, 10)).toBe(source.checkedOn);
    if (source.publishedYear !== undefined) expect(source.publishedYear).toBeLessThanOrEqual(Number(source.checkedOn?.slice(0, 4)));
    if (source.doi !== undefined) expect(source.doi).toMatch(/^10\.\d{4,9}\/\S+$/);
  });

  it('pass the validation schema unchanged, so validated entries keep their metadata', () => {
    for (const [, source] of entries) expect(TheorySourceSchema.parse(source)).toEqual(source);
    expect(() => TheorySourceSchema.parse({ ...entries[0][1], checkedOn: '2026-99-99' })).toThrow();
  });

  it('lists each source once per entry', () => {
    for (const [id, sources] of Object.entries(CATALOG_REFERENCES)) {
      expect(new Set(sources.map(({ url }) => url)).size, id).toBe(sources.length);
    }
  });
});
