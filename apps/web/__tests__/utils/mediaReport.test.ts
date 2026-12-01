import { describe, expect, it } from 'vitest';
import { MEDIA_ITEMS } from '../../data/media';
import { buildMediaReport } from '../../utils/mediaReport';

const t = (key: string) => key.split('.').pop()!;
const item = { ...MEDIA_ITEMS[0], sourceUrl: 'https://example.org/film', relatedTheoryTags: ['A', 'B'] };

describe('buildMediaReport', () => {
  it('lists the curated source and the archive tags', () => {
    expect(buildMediaReport(item, null, 'en', t).references).toEqual([
      { title: `${item.title} sourceLabel`, url: item.sourceUrl, sourceType: 'WEB', provenance: 'CURATED' },
      { title: 'archiveTag: A', sourceType: 'INTERNAL', provenance: 'CURATED' },
      { title: 'archiveTag: B', sourceType: 'INTERNAL', provenance: 'CURATED' },
    ]);
    expect(buildMediaReport({ ...item, sourceUrl: undefined }, null, 'en', t).references).toHaveLength(2);
  });

  it('contains the analysis only if there is one', () => {
    const analysis = { predictiveProgramming: 'From the model' } as never;
    expect(buildMediaReport(item, analysis, 'en', t).findings).toContain('From the model');
    expect(buildMediaReport(item, null, 'en', t).findings).not.toContain('From the model');
  });

  it('uses the texts of the language', () => {
    expect(buildMediaReport(item, null, 'de', t).summary).toBe(item.descriptionDe);
    expect(buildMediaReport(item, null, 'en', t).summary).toBe(item.descriptionEn);
  });
});
