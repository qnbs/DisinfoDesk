/** The globe joins related entries once, whichever of them names the other (#302, #358). */
import { describe, expect, it } from 'vitest';
import { globeEntries } from '@/components/dashboard/catalog';
import { drawGlobe, prepareScene, type GlobeEntry } from '@/components/dashboard/globeRender';
import { getStaticTheories } from '@/utils/theoryCatalog';

const at = (id: string, lat: number, lon: number): GlobeEntry => ({ id, tier: 'low', place: { lat, lon } });

function canvasContext() {
  const fillColors: string[] = [];
  const strokeColors: string[] = [];
  const gradients: string[][] = [];
  const ctx = new Proxy({} as CanvasRenderingContext2D, {
    get: (_target, key) => key === 'createRadialGradient'
      ? () => {
        const stops: string[] = [];
        gradients.push(stops);
        return { addColorStop: (_offset: number, color: string) => stops.push(color) } as CanvasGradient;
      }
      : () => undefined,
    set: (_target, key, value: unknown) => {
      if (key === 'fillStyle' && typeof value === 'string') fillColors.push(value);
      if (key === 'strokeStyle' && typeof value === 'string') strokeColors.push(value);
      return true;
    },
  });
  return { ctx, fillColors, strokeColors, gradients };
}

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

  it('switches the actual canvas sea, grid and entry colors with the selected appearance', () => {
    const scene = prepareScene([at('located', 0, 0)], () => []);
    const dark = canvasContext();
    const light = canvasContext();

    drawGlobe({ ctx: dark.ctx, width: 640, height: 400, appearance: 'dark' }, scene, 0);
    drawGlobe({ ctx: light.ctx, width: 640, height: 400, appearance: 'light' }, scene, 0);

    expect(dark.gradients[1]).toEqual([
      'rgba(22, 78, 99, 0.78)', 'rgba(8, 31, 48, 0.82)', 'rgba(2, 6, 23, 0.9)',
    ]);
    expect(light.gradients[1]).toEqual([
      'rgba(224, 242, 254, 0.64)', 'rgba(203, 213, 225, 0.52)', 'rgba(148, 163, 184, 0.38)',
    ]);
    expect(light.gradients[1].map((colour) => Number(colour.match(/, (0\.\d+)\)$/)?.[1]))).toEqual([0.64, 0.52, 0.38]);
    expect(dark.fillColors).toContain('#22d3ee');
    expect(light.fillColors).toContain('#0e7490');
    expect(dark.strokeColors).toContain('rgba(103, 232, 249, 0.45)');
    expect(light.strokeColors).toContain('rgba(14, 116, 144, 0.55)');
    expect(dark.strokeColors).toContain('#22d3ee');
    expect(light.strokeColors).toContain('#0e7490');
  });
});
