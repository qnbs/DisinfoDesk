import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from '../ui/useReducedMotion';
import { CanvasLoop } from './canvasLoop';
import { drawGlobe, fit, prepareScene, type Frame, type GlobeEntry, type Hit, type Scene } from './globeRender';

/** How close the pointer must come to a point, in CSS pixels. */
const REACH = 14;

interface Spot { x: number; y: number }

function nearest(hits: readonly Hit[], { x, y }: Spot): Hit | null {
  let best: Hit | null = null;
  let distance = REACH;
  for (const hit of hits) {
    const d = Math.hypot(hit.x - x, hit.y - y);
    if (d < distance) [best, distance] = [hit, d];
  }
  return best;
}

/** The same point at (almost) the same place: no need to render the card again. */
const same = (a: Hit | null, b: Hit | null) => a === b || (a !== null && b !== null && a.id === b.id && Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5);

interface MutableValue<T> { current: T }
interface GlobeAnimation {
  frame: Frame;
  scene: Scene;
  hits: MutableValue<Hit[]>;
  pointer: MutableValue<Spot | null>;
  setPointed: React.Dispatch<React.SetStateAction<Hit | null>>;
}

function paintGlobe(animation: GlobeAnimation, time: number): void {
  animation.frame.appearance = document.documentElement.dataset.appearance === 'light' ? 'light' : 'dark';
  animation.hits.current = drawGlobe(animation.frame, animation.scene, time);
  const at = animation.pointer.current;
  if (!at) return;
  animation.setPointed((previous) => {
    const hit = nearest(animation.hits.current, at);
    return same(previous, hit) ? previous : hit;
  });
}

/** Where an event happened on the canvas, in CSS pixels. */
function spotOf(event: React.PointerEvent<HTMLCanvasElement> | React.MouseEvent<HTMLCanvasElement>): Spot {
  const box = event.currentTarget.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

interface EarthGlobeProps {
  entries: readonly GlobeEntry[];
  /** Related entries per id, as the catalog lists them. */
  relations: ReadonlyMap<string, readonly string[]>;
  /** What the picture shows, for screen readers. */
  label: string;
  /** The card shown while a point is pointed at. */
  renderTip: (id: string) => React.ReactNode;
  onPick: (id: string) => void;
}

/**
 * The catalog as an Earth of glowing points (#302): entries at the places their texts name, arcs between related
 * entries, the others in orbit. It turns slowly, pauses off screen and stands still with reduced motion. Pointing at a
 * place shows the entry; clicking opens it. The same entries are listed as links below the globe.
 */
export const EarthGlobe: React.FC<EarthGlobeProps> = ({ entries, relations, label, renderTip, onPick }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hits = useRef<Hit[]>([]);
  /** Where the pointer rests, so that the card follows a place that turns away under it. */
  const pointer = useRef<Spot | null>(null);
  const [pointed, setPointed] = useState<Hit | null>(null);
  const still = useReducedMotion();
  const scene = useMemo(() => prepareScene(entries, (id) => relations.get(id) ?? []), [entries, relations]);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return undefined;
    const frame: Frame = { ctx, width: 0, height: 0, appearance: 'dark' };
    const animation: GlobeAnimation = { frame, scene, hits, pointer, setPointed };
    let latestTime = 0;
    const paint = (time: number) => {
      latestTime = time;
      paintGlobe(animation, time);
    };
    const loop = new CanvasLoop(element, {
      resize: () => fit(element, frame),
      paint,
    }, still);
    const appearance = new MutationObserver(() => paint(still ? 0 : latestTime));
    appearance.observe(document.documentElement, { attributes: true, attributeFilter: ['data-appearance'] });
    loop.start();
    return () => {
      appearance.disconnect();
      loop.stop();
    };
  }, [scene, still]);

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    pointer.current = spotOf(event);
    setPointed(nearest(hits.current, pointer.current));
  };
  const leave = () => {
    pointer.current = null;
    setPointed(null);
  };
  // The target comes from where the click or tap is, not from an earlier hover: a tap has none, and the globe turns.
  const pick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = nearest(hits.current, spotOf(event));
    if (hit) onPick(hit.id);
  };

  return (
    <div className="absolute inset-0">
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        className={pointed ? 'block cursor-pointer' : 'block'}
        onPointerMove={point}
        onPointerLeave={leave}
        onClick={pick}
      />
      {pointed && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 w-56 -translate-x-1/2 -translate-y-[calc(100%+14px)] animate-fade-in rounded-lg border border-accent-cyan/40 bg-slate-950/90 p-3 shadow-[0_0_24px_rgba(6,182,212,0.25)] backdrop-blur-md"
          style={{ left: pointed.x, top: pointed.y }}
        >
          {renderTip(pointed.id)}
        </div>
      )}
    </div>
  );
};
