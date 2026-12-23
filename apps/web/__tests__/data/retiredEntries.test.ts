import { describe, expect, it, vi } from 'vitest';
import { MEDIA_ITEMS } from '@/data/media';
import { CATALOG_REFERENCES } from '@/data/references';
import { RETIRED_ENTRIES, retiredTitle } from '@/data/retiredEntries';
import { CATALOG_PLACES } from '@/data/places';
import { SOURCED_ENTRY_IDS } from '@/data/sourcedEntries';
import { savedAnalysesOf } from '@/services/aiOrchestrationService';
import { dbService } from '@/services/dbService';
import { getStaticTheories } from '@/utils/theoryCatalog';

vi.mock('@/services/dbService', () => ({ dbService: { getAll: vi.fn() } }));

const RETIRED = Object.keys(RETIRED_ENTRIES);

describe('entries that the owner removed', () => {
  it.each(['de', 'en'] as const)('are not in the catalog and nothing refers to them (%s)', (language) => {
    const catalog = getStaticTheories(language);
    expect(catalog).toHaveLength(69);
    const used = [
      ...catalog.flatMap(({ id, relatedIds = [] }) => [id, ...relatedIds]),
      ...Object.keys(CATALOG_REFERENCES), ...Object.keys(CATALOG_PLACES), ...SOURCED_ENTRY_IDS,
    ];
    expect(RETIRED.filter((id) => used.includes(id))).toEqual([]);
    const titles = RETIRED.map((id) => retiredTitle(id, language));
    expect(MEDIA_ITEMS.flatMap(({ relatedTheoryTags }) => relatedTheoryTags).filter((tag) => titles.includes(tag))).toEqual([]);
  });

  it('keep a title in both languages; other ids have none', () => {
    expect(retiredTitle('t1', 'de')).toBe('Die flache Erde');
    expect(retiredTitle('t1', 'en')).toBe('Flat Earth');
    for (const id of ['t2', 'constructor', '', undefined]) expect(retiredTitle(id, 'en')).toBeUndefined();
  });

  it('give back everything saved about them, also fact checks with notes, but nothing of another entry', async () => {
    const record = (id: string, timestamp: number, notes?: string) => ({ id, timestamp, notes, title: id, language: 'en', data: { sources: [] } });
    vi.mocked(dbService.getAll).mockResolvedValue([
      record('t1', 1), record('fc_t1_1780000000000', 3, 'my notes'), record('fc_t11_1780000000000', 4, 'other'), record('t11', 2),
    ]);
    const saved = await savedAnalysesOf('t1');
    expect(saved.map(({ notes }) => notes)).toEqual(['my notes', undefined]);
  });
});
