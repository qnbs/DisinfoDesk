import React, { useEffect, useRef } from 'react';
import { cn } from '../ui/Common';
import { useReducedMotion } from '../ui/useReducedMotion';

interface Spark { x: number; y: number; vx: number; vy: number; life: number; violet: boolean }

const spark = (x: number, y: number, lift: number): Spark => ({
  x,
  y,
  vx: (Math.random() - 0.5) * 1.6,
  vy: -0.4 - Math.random() * lift,
  life: 1,
  violet: Math.random() < 0.4,
});

/**
 * The Generator's reactor (#371): sparks rise around the skull by themselves and gather wherever a pointer or a finger
 * moves. It is play and changes nothing in the result; the old field had to be filled with mouse movement before the
 * Generator would run, which shut out keyboard and touch (#373). Reduced motion leaves the skull still.
 */
export const NoiseField: React.FC<{ busy: boolean }> = ({ busy }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sparks = useRef<Spark[]>([]);
  const size = useRef({ w: 0, h: 0 });
  const still = useReducedMotion();

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx || still) return undefined;
    const fit = () => {
      const { width, height } = element.getBoundingClientRect();
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      size.current = { w: width, h: height };
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    observer?.observe(element);
    fit();
    const rootStyle = typeof getComputedStyle === 'function' ? getComputedStyle(document.documentElement) : null;
    const accentCyan = rootStyle?.getPropertyValue('--color-accent-cyan').trim() || '#06b6d4';
    const accentPurple = rootStyle?.getPropertyValue('--color-accent-purple').trim() || '#a78bfa';
    let frame = 0;
    const tick = () => {
      const { w, h } = size.current;
      if (sparks.current.length < 160 && Math.random() < (busy ? 0.7 : 0.18)) sparks.current.push(spark(Math.random() * w, h + 2, busy ? 1.6 : 0.6));
      ctx.clearRect(0, 0, w, h);
      sparks.current = sparks.current.filter((s) => s.life > 0);
      for (const s of sparks.current) {
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.012;
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.fillStyle = s.violet ? accentPurple : accentCyan;
        ctx.fillRect(s.x, s.y, 1.6, 1.6);
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [still, busy]);

  const stir = (event: React.PointerEvent<HTMLDivElement>) => {
    if (still || sparks.current.length > 220) return;
    const box = event.currentTarget.getBoundingClientRect();
    for (let i = 0; i < 3; i += 1) sparks.current.push(spark(event.clientX - box.left, event.clientY - box.top, 1.2));
  };

  return (
    <div onPointerMove={stir} className="relative h-36 overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-inner">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.14),transparent_65%)]" />
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="relative flex h-20 w-20 items-center justify-center">
          <span className={cn('absolute inset-0 rounded-full border border-dashed border-accent-cyan/40', busy ? 'animate-[spin_2.5s_linear_infinite]' : 'animate-spin-slow')} />
          <span className="absolute inset-3 rounded-full bg-accent-purple/15 blur-xl" />
          <span className={cn('relative text-5xl leading-none drop-shadow-[0_0_18px_rgba(167,139,250,0.6)]', busy && 'animate-pulse')}>💀</span>
        </div>
      </div>
    </div>
  );
};
