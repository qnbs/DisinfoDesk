import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from '../ui/useReducedMotion';
import { CanvasLoop } from './canvasLoop';
import { drawGlobe, fit, prepareScene, type Frame, type GlobeEntry, type Hit } from './globeRender';

/** How close the pointer must come to a point, in CSS pixels. */
const REACH = 14;

function nearest(hits: readonly Hit[], x: number, y: number): Hit | null {
  let best: Hit | null = null;
  let distance = REACH;
  for (const hit of hits) {
    const d = Math.hypot(hit.x - x, hit.y - y);
    if (d < distance) [best, distance] = [hit, d];
  }
  return best;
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
  const [pointed, setPointed] = useState<Hit | null>(null);
  const still = useReducedMotion();
  const scene = useMemo(() => prepareScene(entries, (id) => relations.get(id) ?? []), [entries, relations]);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return undefined;
    const frame: Frame = { ctx, width: 0, height: 0 };
    const loop = new CanvasLoop(element, {
      resize: () => fit(element, frame),
      paint: (time) => {
        hits.current = drawGlobe(frame, scene, time);
      },
    }, still);
    loop.start();
    return () => loop.stop();
  }, [scene, still]);

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setPointed(nearest(hits.current, event.clientX - box.left, event.clientY - box.top));
  };

  return (
    <div className="absolute inset-0">
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        className={pointed ? 'block cursor-pointer' : 'block'}
        onPointerMove={point}
        onPointerLeave={() => setPointed(null)}
        onClick={() => pointed && onPick(pointed.id)}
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
