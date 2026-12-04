import { describe, expect, it } from 'vitest';
import { renderWorld } from '@/components/virality/seirRenderer';
import type { SimulationWorld } from '@/components/virality/seirEngine';

function recordingContext() {
  const fillColors: string[] = [];
  const ctx = new Proxy({} as CanvasRenderingContext2D, {
    get: () => () => undefined,
    set: (_target, key, value: unknown) => {
      if (key === 'fillStyle' && typeof value === 'string') fillColors.push(value);
      return true;
    },
  });
  return { ctx, fillColors };
}

const world: SimulationWorld = {
  width: 120,
  height: 80,
  rng: () => 0.5,
  particles: [],
  agents: [{
    id: 1,
    x: 40,
    y: 30,
    vx: 0,
    vy: 0,
    type: 'NORMAL',
    state: 'INFECTED',
    infectionTimer: 0,
    incubationTimer: 0,
    resistance: 0,
    affinity: 0,
  }],
};

describe('SEIR canvas appearance', () => {
  it('uses a light surface and readable status colors when Light is selected', () => {
    const dark = recordingContext();
    const light = recordingContext();

    renderWorld(dark.ctx, world, { mode: 'NETWORK', timeMs: 0, reducedMotion: true, appearance: 'dark' });
    renderWorld(light.ctx, world, { mode: 'NETWORK', timeMs: 0, reducedMotion: true, appearance: 'light' });

    expect(dark.fillColors).toContain('#020617');
    expect(dark.fillColors).toContain('#ef4444');
    expect(light.fillColors).toContain('#f5f7fb');
    expect(light.fillColors).toContain('#b91c1c');
  });
});
