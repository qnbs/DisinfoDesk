import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from '../ui/useReducedMotion';
import { CanvasLoop } from './canvasLoop';
import {
  clampTipPosition,
  drawGlobe,
  fit,
  prepareScene,
  type Frame,
  type GlobeEntry,
  type Hit,
  type Scene,
  type TipPosition,
} from './globeRender';

/** Hit radii in CSS pixels: compact for mouse precision, 44px diameter for touch taps. */
const REACH_MOUSE = 14;
const REACH_TOUCH = 22;

interface Spot { x: number; y: number }
interface PointerSpot extends Spot { reach: number }
interface PointedTip extends TipPosition { id: string }

const reachFor = (pointerType: string): number => (pointerType === 'touch' ? REACH_TOUCH : REACH_MOUSE);

function nearest(hits: readonly Hit[], { x, y }: Spot, reach = REACH_MOUSE): Hit | null {
  let best: Hit | null = null;
  let distance = reach;
  for (const hit of hits) {
    const d = Math.hypot(hit.x - x, hit.y - y);
    if (d < distance) [best, distance] = [hit, d];
  }
  return best;
}

function toPointedTip(hit: Hit | null, bounds: { width: number; height: number }): PointedTip | null {
  if (!hit) return null;
  return { id: hit.id, ...clampTipPosition(hit, bounds) };
}

/** The same point at (almost) the same clamped place: no need to render the card again. */
const same = (a: PointedTip | null, b: PointedTip | null) =>
  a === b || (
    a !== null
    && b !== null
    && a.id === b.id
    && a.placement === b.placement
    && Math.abs(a.left - b.left) < 0.5
    && Math.abs(a.top - b.top) < 0.5
  );

interface MutableValue<T> { current: T }
interface GlobeAnimation {
  frame: Frame;
  scene: Scene;
  hits: MutableValue<Hit[]>;
  pointer: MutableValue<PointerSpot | null>;
  highlighted: MutableValue<string | null>;
  setPointed: React.Dispatch<React.SetStateAction<PointedTip | null>>;
}

function paintGlobe(animation: GlobeAnimation, time: number): void {
  animation.frame.appearance = document.documentElement.dataset.appearance === 'light' ? 'light' : 'dark';
  animation.hits.current = drawGlobe(animation.frame, animation.scene, time, animation.highlighted.current);
  const at = animation.pointer.current;
  if (!at) return;
  animation.setPointed((previous) => {
    const next = toPointedTip(nearest(animation.hits.current, at, at.reach), animation.frame);
    return same(previous, next) ? previous : next;
  });
}

interface MountGlobeConfig {
  element: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  scene: Scene;
  still: boolean;
  hits: MutableValue<Hit[]>;
  pointer: MutableValue<PointerSpot | null>;
  highlighted: MutableValue<string | null>;
  repaint: MutableValue<(() => void) | null>;
  setPointed: React.Dispatch<React.SetStateAction<PointedTip | null>>;
}

function mountGlobeLoop({
  element,
  ctx,
  scene,
  still,
  hits,
  pointer,
  highlighted,
  repaint,
  setPointed,
}: MountGlobeConfig): () => void {
  const frame: Frame = { ctx, width: 0, height: 0, appearance: 'dark' };
  const animation: GlobeAnimation = { frame, scene, hits, pointer, highlighted, setPointed };
  let latestTime = 0;
  const paint = (time: number) => {
    latestTime = time;
    paintGlobe(animation, time);
  };
  const triggerRepaint = () => paint(still ? 0 : latestTime);
  repaint.current = triggerRepaint;
  const loop = new CanvasLoop(element, { resize: () => fit(element, frame), paint }, still);
  const appearance = new MutationObserver(triggerRepaint);
  appearance.observe(document.documentElement, { attributes: true, attributeFilter: ['data-appearance'] });
  loop.start();
  return () => {
    repaint.current = null;
    appearance.disconnect();
    loop.stop();
  };
}

/** Where an event happened on the canvas, in CSS pixels. */
function spotOf(event: React.PointerEvent<HTMLCanvasElement> | React.MouseEvent<HTMLCanvasElement>): Spot {
  const box = event.currentTarget.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

const GlobeTooltipCard: React.FC<{ pointed: PointedTip; children: React.ReactNode }> = ({ pointed, children }) => {
  const tipTranslate = pointed.placement === 'below'
    ? '-translate-x-1/2 translate-y-4'
    : '-translate-x-1/2 -translate-y-[calc(100%+14px)]';
  return (
    <div
      aria-hidden="true"
      data-globe-tip-placement={pointed.placement}
      className={`appearance-dark-island pointer-events-none absolute z-10 w-56 max-w-[calc(100%-1.5rem)] ${tipTranslate} animate-fade-in motion-reduce:animate-none rounded-lg border border-accent-cyan/40 bg-slate-950/90 p-3 shadow-[0_0_24px_rgba(6,182,212,0.25)] backdrop-blur-md`}
      style={{ left: pointed.left, top: pointed.top }}
    >
      {children}
    </div>
  );
};

interface EarthGlobeProps {
  entries: readonly GlobeEntry[];
  /** Related entries per id, as the catalog lists them. */
  relations: ReadonlyMap<string, readonly string[]>;
  /** What the picture shows, for screen readers. */
  label: string;
  /** Optional catalog entry id highlighted via the accessible place list. */
  highlightedId?: string | null;
  /** The card shown while a point is pointed at. */
  renderTip: (id: string) => React.ReactNode;
  onPick: (id: string) => void;
}

/**
 * The catalog as an Earth of glowing points (#302, #383): entries at the places their texts name, arcs between related
 * entries, the others in orbit. It turns slowly, pauses off screen and stands still with reduced motion. Pointing at a
 * place shows a viewport-clamped card; clicking or tapping opens it. The same entries are listed as links below.
 */
export const EarthGlobe: React.FC<EarthGlobeProps> = ({
  entries,
  relations,
  label,
  highlightedId = null,
  renderTip,
  onPick,
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hits = useRef<Hit[]>([]);
  /** Where the pointer rests and its active hit reach, so tooltips stay stable across animation frames. */
  const pointer = useRef<PointerSpot | null>(null);
  const highlighted = useRef<string | null>(highlightedId);
  const repaint = useRef<(() => void) | null>(null);
  const lastPointerType = useRef<string>('mouse');
  const [pointed, setPointed] = useState<PointedTip | null>(null);
  const still = useReducedMotion();
  const scene = useMemo(() => prepareScene(entries, (id) => relations.get(id) ?? []), [entries, relations]);

  useEffect(() => {
    highlighted.current = highlightedId;
    repaint.current?.();
  }, [highlightedId]);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return undefined;
    return mountGlobeLoop({ element, ctx, scene, still, hits, pointer, highlighted, repaint, setPointed });
  }, [scene, still]);

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const reach = reachFor(event.pointerType);
    lastPointerType.current = event.pointerType;
    const box = event.currentTarget.getBoundingClientRect();
    pointer.current = { x: event.clientX - box.left, y: event.clientY - box.top, reach };
    setPointed(toPointedTip(nearest(hits.current, pointer.current, reach), box));
  };
  const leave = () => {
    pointer.current = null;
    setPointed(null);
  };
  // The target comes from where the click or tap is, not from an earlier hover: a tap has none, and the globe turns.
  const pick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = nearest(hits.current, spotOf(event), reachFor(lastPointerType.current));
    if (hit) onPick(hit.id);
  };

  return (
    <div className="absolute inset-0">
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        className={pointed ? 'block cursor-pointer' : 'block'}
        onPointerDown={(event) => { lastPointerType.current = event.pointerType; }}
        onPointerMove={point}
        onPointerLeave={leave}
        onPointerCancel={leave}
        onClick={pick}
      />
      {pointed && <GlobeTooltipCard pointed={pointed}>{renderTip(pointed.id)}</GlobeTooltipCard>}
    </div>
  );
};
