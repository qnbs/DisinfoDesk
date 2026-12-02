/** The globe joins related entries once, whichever of them names the other (#302, #358). */
import { describe, expect, it } from 'vitest';
import { globeEntries } from '@/components/dashboard/catalog';
import { prepareScene, type GlobeEntry } from '@/components/dashboard/globeRender';
import { getStaticTheories } from '@/utils/theoryCatalog';

const at = (id: string, lat: number, lon: number): GlobeEntry => ({ id, tier: 'low', place: { lat, lon } });

describe('globe scene', () => {
  it('draws one arc per related pair, also when only one side names the other, and none to the orbit', () => {
    const entries: GlobeEntry[] = [at('a', 0, 0), at('b', 10, 10), at('c', -10, 40), { id: 'd', tier: 'extreme' }];
    const related: Record<string, string[]> = { a: ['b', 'd'], b: ['a'], c: ['a'], d: ['a'] };
    const scene = prepareScene(entries, (id) => related[id] ?? []);
    expect(scene.links).toEqual([['a', 'b'], ['a', 'c']]);
    expect(scene.arcs).toHaveLength(2);
    expect(scene.orbiting.map(({ id }) => id)).toEqual(['d']);
  });

  it('keeps the one-way relations of the catalog, such as Shakespeare to the Freemasons', () => {
    const theories = getStaticTheories('en');
    const relations = new Map(theories.map(({ id, relatedIds }) => [id, relatedIds ?? []]));
    const scene = prepareScene(globeEntries(theories), (id) => relations.get(id) ?? []);
    expect(relations.get('t34')).not.toContain('t60');
    expect(scene.links).toContainEqual(['t34', 't60']);
  });
});
