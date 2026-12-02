/** A place on the globe only where the entry's own text names it, in both languages (#302). */
import { describe, expect, it } from 'vitest';
import { CATALOG_PLACES } from '@/data/places';
import { getStaticTheories } from '@/utils/theoryCatalog';

const text = (language: 'de' | 'en', id: string) => {
  const entry = getStaticTheories(language).find((theory) => theory.id === id);
  return entry ? `${entry.title} ${entry.shortDescription}`.toLowerCase() : null;
};

describe('places of the catalog', () => {
  it.each(Object.entries(CATALOG_PLACES))('%s is named by its own entry in both languages', (id, { named }) => {
    expect(text('en', id)).toContain(named.en.toLowerCase());
    expect(text('de', id)).toContain(named.de.toLowerCase());
  });

  it.each(Object.entries(CATALOG_PLACES))('%s lies on the Earth', (_, { lat, lon }) => {
    expect(Math.abs(lat)).toBeLessThanOrEqual(90);
    expect(Math.abs(lon)).toBeLessThanOrEqual(180);
    expect(Math.round(lat * 10) / 10).toBe(lat);
    expect(Math.round(lon * 10) / 10).toBe(lon);
  });
});
