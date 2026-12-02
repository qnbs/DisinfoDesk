import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from '../ui/useReducedMotion';
import type { Tier } from './catalog';
import { draw, fit, spherePoints, type Frame, type Point } from './sphereRender';

/**
 * Turns the sphere while it may move and is seen; otherwise it paints a single frame. It follows the size of the
 * canvas, whether the canvas is on screen and whether its tab is shown, and lets go of all of it on `stop`.
 */
class SphereLoop {
  private request = 0;
  private onScreen = true;
  private readonly frame: Frame;
  private readonly places: readonly Point[];
  private readonly observers: { disconnect: () => void }[] = [];

  constructor(
    private readonly element: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    private readonly entries: readonly Tier[],
    private readonly still: boolean,
  ) {
    this.frame = { ctx, width: 0, height: 0 };
    this.places = spherePoints(entries.length);
  }

  start(): void {
    if (typeof ResizeObserver !== 'undefined') this.observe(new ResizeObserver(this.resize), this.element.parentElement ?? this.element);
    if (typeof IntersectionObserver !== 'undefined') this.observe(new IntersectionObserver(this.sight), this.element);
    document.addEventListener('visibilitychange', this.restart);
    this.resize();
  }

  stop(): void {
    cancelAnimationFrame(this.request);
    for (const observer of this.observers) observer.disconnect();
    document.removeEventListener('visibilitychange', this.restart);
  }

  private observe(observer: ResizeObserver | IntersectionObserver, target: Element): void {
    observer.observe(target);
    this.observers.push(observer);
  }

  private moving(): boolean {
    return !this.still && this.onScreen && !document.hidden;
  }

  private readonly resize = () => {
    fit(this.element, this.frame);
    this.restart();
  };

  private readonly sight = (entries: IntersectionObserverEntry[]) => {
    this.onScreen = entries.some(({ isIntersecting }) => isIntersecting);
    this.restart();
  };

  private readonly restart = () => {
    cancelAnimationFrame(this.request);
    this.paint(performance.now());
  };

  private readonly paint = (time: number) => {
    draw(this.frame, this.entries, this.places, this.still ? 0 : time);
    this.request = this.moving() ? requestAnimationFrame(this.paint) : 0;
  };
}

interface CatalogSphereProps {
  /** One level per entry of the catalog. */
  entries: readonly Tier[];
  /** What the picture shows, for screen readers. */
  label: string;
}

/**
 * The catalog as a turning sphere: one point per entry, coloured by its danger level. The places on the sphere mean
 * nothing; it is no map.
 */
export const CatalogSphere: React.FC<CatalogSphereProps> = ({ entries, label }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();
  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return undefined;
    const loop = new SphereLoop(element, ctx, entries, still);
    loop.start();
    return () => loop.stop();
  }, [entries, still]);
  return (
    <div className="absolute inset-0">
      <canvas ref={canvas} role="img" aria-label={label} className="block" />
    </div>
  );
};
