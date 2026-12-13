/** The globe joins related entries once, whichever of them names the other (#302, #358). */
import { describe, expect, it } from 'vitest';
import { globeEntries } from '@/components/dashboard/catalog';
import { clampTipPosition, drawGlobe, prepareScene, type GlobeEntry } from '@/components/dashboard/globeRender';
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

  it('draws a concentric highlight reticle when a front-hemisphere entry is highlighted (#383)', () => {
    const scene = prepareScene([at('located', 0, 0)], () => []);
    const baseline = canvasContext();
    const highlighted = canvasContext();

    drawGlobe({ ctx: baseline.ctx, width: 640, height: 400, appearance: 'dark' }, scene, 0);
    drawGlobe({ ctx: highlighted.ctx, width: 640, height: 400, appearance: 'dark' }, scene, 0, 'located');

    expect(highlighted.strokeColors.length).toBe(baseline.strokeColors.length + 2);
    expect(highlighted.strokeColors.slice(-3, -1)).toEqual(['rgba(34, 211, 238, 0.6)', 'rgba(103, 232, 249, 0.45)']);
  });

  it('clamps globe hover tooltips inside narrow/wide containers and flips below northern-rim markers (#383)', () => {
    // Left rim clamps inside [124, 516] for 640px width
    expect(clampTipPosition({ x: 18, y: 200 }, { width: 640, height: 400 })).toEqual({
      left: 124,
      top: 200,
      placement: 'above',
    });
    // Right rim clamps inside [124, 516]
    expect(clampTipPosition({ x: 630, y: 200 }, { width: 640, height: 400 })).toEqual({
      left: 516,
      top: 200,
      placement: 'above',
    });
    // Top rim flips tooltip below the marker
    expect(clampTipPosition({ x: 320, y: 40 }, { width: 640, height: 400 })).toEqual({
      left: 320,
      top: 40,
      placement: 'below',
    });
    // Narrow 240px and ultra-narrow 180px containers center horizontally
    expect(clampTipPosition({ x: 10, y: 180 }, { width: 240, height: 300 })).toEqual({
      left: 120,
      top: 180,
      placement: 'above',
    });
    expect(clampTipPosition({ x: 160, y: 180 }, { width: 180, height: 300 })).toEqual({
      left: 90,
      top: 180,
      placement: 'above',
    });
  });
});
