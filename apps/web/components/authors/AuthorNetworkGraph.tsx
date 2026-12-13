import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Author } from '../../types';
import {
  buildAuthorNetworkModel,
  findAuthorNodeAtPoint,
  SETTLED_ENERGY_EPSILON,
  STATIC_SETTLE_STEPS,
  stepAuthorNetworkPhysics,
  type AuthorGraphLink,
  type AuthorGraphNode,
  type AuthorNetworkModel,
  type ViewportBounds,
} from '../../utils/authorNetworkModel';
import { useReducedMotion } from '../ui/useReducedMotion';

const DEFAULT_ACCENT = '#06b6d4';
const DEFAULT_BOUNDS: ViewportBounds = { width: 640, height: 350 };
const MAX_ANIMATION_FRAMES = 240;

interface NetworkDrawFrame {
  readonly ctx: CanvasRenderingContext2D;
  readonly nodes: readonly AuthorGraphNode[];
  readonly links: readonly AuthorGraphLink[];
  readonly bounds: ViewportBounds;
  readonly accent: string;
  readonly activeId: string | null;
}

function resolveCanvasAccent(container: HTMLElement | null): string {
  if (!container) return DEFAULT_ACCENT;
  return getComputedStyle(container).getPropertyValue('--color-accent-cyan').trim() || DEFAULT_ACCENT;
}

function drawNetworkLinks(frame: NetworkDrawFrame): void {
  const { ctx, nodes, links, accent, activeId } = frame;
  for (const link of links) {
    const source = nodes[link.sourceIndex];
    const target = nodes[link.targetIndex];
    const dist = Math.hypot(target.x - source.x, target.y - source.y);
    const isHighlighted = activeId !== null && (source.id === activeId || target.id === activeId);
    if (dist >= 240 && !isHighlighted) continue;

    ctx.beginPath();
    ctx.lineWidth = isHighlighted ? 1.5 : 0.6;
    const alpha = Math.max(0.08, 0.24 * (1 - dist / 240));
    ctx.strokeStyle = isHighlighted ? accent : `rgba(148, 163, 184, ${alpha})`;
    ctx.moveTo(source.x, source.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
  }
}

function drawNetworkNodes(frame: NetworkDrawFrame): void {
  const { ctx, nodes, accent, activeId } = frame;
  for (const node of nodes) {
    const isActive = node.id === activeId;
    ctx.beginPath();
    ctx.arc(node.x, node.y, isActive ? node.radius + 2.5 : node.radius, 0, Math.PI * 2);
    ctx.fillStyle = isActive ? '#ffffff' : accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = isActive ? 14 : 8;
    ctx.fill();
    ctx.shadowBlur = 0;

    if (!isActive) continue;
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius + 6, 0, Math.PI * 2);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawAuthorNetworkFrame(frame: NetworkDrawFrame): void {
  frame.ctx.clearRect(0, 0, frame.bounds.width, frame.bounds.height);
  drawNetworkLinks(frame);
  drawNetworkNodes(frame);
}

function configureCanvasDpr(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  bounds: ViewportBounds,
): void {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = bounds.width * dpr;
  canvas.height = bounds.height * dpr;
  canvas.style.width = `${bounds.width}px`;
  canvas.style.height = `${bounds.height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function formatLinkCount(count: number, t: (key: string, options?: Record<string, unknown>) => string): string {
  if (count === 0) return t('authors.networkNoSharedTopics');
  if (count === 1) return t('authors.networkSharedTopicsOne');
  return t('authors.networkSharedTopics', { count });
}

function useElementVisible(ref: React.RefObject<HTMLDivElement | null>): boolean {
  const [isVisible, setIsVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return isVisible;
}

function useElementBounds(ref: React.RefObject<HTMLDivElement | null>): ViewportBounds {
  const [bounds, setBounds] = useState<ViewportBounds>(DEFAULT_BOUNDS);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const syncSize = () => {
      const next: ViewportBounds = {
        width: Math.max(el.clientWidth || DEFAULT_BOUNDS.width, 240),
        height: Math.max(el.clientHeight || DEFAULT_BOUNDS.height, 240),
      };
      setBounds((prev) => (prev.width === next.width && prev.height === next.height ? prev : next));
    };
    syncSize();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(syncSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return bounds;
}

interface CanvasControllerOptions {
  readonly canvasRef: React.RefObject<HTMLCanvasElement | null>;
  readonly containerRef: React.RefObject<HTMLDivElement | null>;
  readonly authors: readonly Author[];
  readonly bounds: ViewportBounds;
  readonly isVisible: boolean;
  readonly reducedMotion: boolean;
  readonly activeId: string | null;
}

function runSettlingAnimation(
  model: Pick<AuthorNetworkModel, 'nodes' | 'links'>,
  bounds: ViewportBounds,
  paint: () => void,
): () => void {
  let animationFrame = 0;
  let ticks = 0;
  const render = () => {
    const energy = stepAuthorNetworkPhysics(model, bounds, 1);
    paint();
    ticks += 1;
    if (ticks < MAX_ANIMATION_FRAMES && energy >= SETTLED_ENERGY_EPSILON) {
      animationFrame = requestAnimationFrame(render);
    }
  };
  render();
  return () => cancelAnimationFrame(animationFrame);
}

function useAuthorNetworkCanvas(options: CanvasControllerOptions) {
  const { canvasRef, containerRef, authors, bounds, isVisible, reducedMotion, activeId } = options;
  const nodesRef = useRef<AuthorGraphNode[]>([]);
  const linksRef = useRef<AuthorGraphLink[]>([]);
  const activeIdRef = useRef<string | null>(activeId);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = isVisible ? canvas?.getContext('2d') : null;
    if (!canvas || !ctx) return undefined;

    configureCanvasDpr(canvas, ctx, bounds);
    const accent = resolveCanvasAccent(containerRef.current);
    const model = buildAuthorNetworkModel(authors, bounds);
    stepAuthorNetworkPhysics(model, bounds, STATIC_SETTLE_STEPS);
    nodesRef.current = model.nodes;
    linksRef.current = model.links;

    const paint = () => drawAuthorNetworkFrame({
      ctx,
      nodes: model.nodes,
      links: model.links,
      bounds,
      accent,
      activeId: activeIdRef.current,
    });

    if (reducedMotion) {
      paint();
      return undefined;
    }
    return runSettlingAnimation(model, bounds, paint);
  }, [authors, bounds, canvasRef, containerRef, isVisible, reducedMotion]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx || nodesRef.current.length === 0) return;
    drawAuthorNetworkFrame({
      ctx,
      nodes: nodesRef.current,
      links: linksRef.current,
      bounds,
      accent: resolveCanvasAccent(containerRef.current),
      activeId,
    });
  }, [activeId, bounds, canvasRef, containerRef]);

  return nodesRef;
}

interface AuthorNetworkIndexProps {
  readonly authors: readonly Author[];
  readonly linkCountById: ReadonlyMap<string, number>;
  readonly activeId: string | null;
  readonly onHover: (id: string | null) => void;
  readonly onFocusChange: (id: string | null) => void;
  readonly onSelect: (id: string) => void;
}

const AuthorNetworkIndex: React.FC<AuthorNetworkIndexProps> = ({
  authors,
  linkCountById,
  activeId,
  onHover,
  onFocusChange,
  onSelect,
}) => {
  const { t } = useTranslation();

  return (
    <section
      aria-label={t('authors.networkIndexTitle')}
      className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 sm:p-5"
    >
      <div className="mb-3">
        <h2 className="text-xs font-bold uppercase tracking-widest text-white">
          {t('authors.networkIndexTitle')}
        </h2>
        <p className="mt-1 text-xs text-slate-400">{t('authors.networkIndexHint')}</p>
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {authors.map((author) => {
          const linkCount = linkCountById.get(author.id) ?? 0;
          const isChecked = Boolean(author.checkedOn && author.sources && author.sources.length > 0);
          const isHighlighted = activeId === author.id;
          const linkSummary = formatLinkCount(linkCount, t);
          const baseLabel = t('authors.networkOpenProfile', { name: author.name });
          const accessibleLabel = isChecked
            ? `${baseLabel} — ${t('authors.detail.sourceCheckedBadge')}, ${linkSummary}`
            : `${baseLabel} — ${linkSummary}`;

          return (
            <li key={author.id}>
              <button
                type="button"
                data-navigation-focus-key={`author-network:${author.id}`}
                aria-label={accessibleLabel}
                onMouseEnter={() => onHover(author.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onFocusChange(author.id)}
                onBlur={() => onFocusChange(null)}
                onClick={() => onSelect(author.id)}
                className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
                  isHighlighted
                    ? 'border-accent-cyan/60 bg-slate-800/80 text-white'
                    : 'border-slate-800 bg-slate-950/60 text-slate-200 hover:border-slate-600 hover:bg-slate-800/50'
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-white truncate">
                    <span className="truncate">{author.name}</span>
                    {isChecked && (
                      <CheckCircle2
                        size={12}
                        aria-hidden="true"
                        className="shrink-0 text-emerald-400"
                      />
                    )}
                  </span>
                  <span className="block font-mono text-[10px] text-slate-400 truncate">
                    {linkSummary}
                  </span>
                </span>
                <ArrowRight size={14} aria-hidden="true" className="shrink-0 text-slate-400" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

interface AuthorNetworkGraphProps {
  readonly authors: readonly Author[];
  readonly onSelect: (id: string) => void;
}

export const AuthorNetworkGraph: React.FC<AuthorNetworkGraphProps> = React.memo(({ authors, onSelect }) => {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const activeId = hoveredId ?? focusedId;
  const isVisible = useElementVisible(containerRef);
  const bounds = useElementBounds(containerRef);

  const summaryModel = useMemo(
    () => buildAuthorNetworkModel(authors, bounds),
    [authors, bounds],
  );
  const activeAuthor = useMemo(
    () => authors.find((author) => author.id === activeId) ?? null,
    [authors, activeId],
  );
  const nodesRef = useAuthorNetworkCanvas({
    canvasRef,
    containerRef,
    authors,
    bounds,
    isVisible,
    reducedMotion,
    activeId,
  });

  const hitTestCanvas = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return findAuthorNodeAtPoint(nodesRef.current, { x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div data-navigation-anchor="authors-network" className="space-y-4">
      <div
        ref={containerRef}
        className="appearance-dark-island w-full h-[350px] md:h-[520px] bg-slate-950 rounded-xl border border-slate-800 relative overflow-hidden shadow-inner"
      >
        <div className="absolute inset-0 texture-weave opacity-20 pointer-events-none" />
        <canvas
          ref={canvasRef}
          onPointerMove={(e) => setHoveredId(hitTestCanvas(e)?.id ?? null)}
          onPointerLeave={() => setHoveredId(null)}
          onClick={(e) => {
            const hit = hitTestCanvas(e);
            if (hit) onSelect(hit.id);
          }}
          className={`block w-full h-full relative z-10 ${activeAuthor ? 'cursor-pointer' : 'cursor-crosshair'}`}
          role="img"
          aria-label={t('authors.graphLabel')}
        />
        <div
          role="status"
          aria-live="polite"
          className={
            activeAuthor
              ? 'absolute top-4 left-4 right-4 sm:right-auto max-w-sm rounded-lg border border-accent-cyan/40 bg-slate-950/90 px-3.5 py-2.5 text-xs text-white shadow-lg backdrop-blur pointer-events-none z-20'
              : 'sr-only'
          }
        >
          {activeAuthor && (
            <>
              <div className="font-bold text-white">{activeAuthor.name}</div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-300">
                {formatLinkCount(summaryModel.linkCountById.get(activeAuthor.id) ?? 0, t)}
              </div>
            </>
          )}
        </div>
        <div className="absolute bottom-4 left-4 right-4 sm:right-auto max-w-md p-3 bg-slate-900/90 backdrop-blur rounded border border-slate-700 text-[11px] font-mono text-slate-300 pointer-events-none z-20 space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" aria-hidden="true" />
            <span>{t('authors.standardNode')}</span>
            {reducedMotion && (
              <span className="ml-auto rounded border border-slate-600 bg-slate-950/80 px-1.5 py-0.5 text-[10px] text-slate-200">
                {t('authors.networkReducedMotion')}
              </span>
            )}
          </div>
          <div className="text-slate-300">{t('authors.graphLine')}</div>
        </div>
      </div>

      <AuthorNetworkIndex
        authors={authors}
        linkCountById={summaryModel.linkCountById}
        activeId={activeId}
        onHover={setHoveredId}
        onFocusChange={setFocusedId}
        onSelect={onSelect}
      />
    </div>
  );
});
