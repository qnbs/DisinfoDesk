import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Author } from '../../types';
import {
  buildAuthorNetworkModel,
  findAuthorNodeAtPoint,
  STATIC_SETTLE_STEPS,
  stepAuthorNetworkPhysics,
  type AuthorGraphLink,
  type AuthorGraphNode,
} from '../../utils/authorNetworkModel';
import { useReducedMotion } from '../ui/useReducedMotion';

const DEFAULT_ACCENT = '#06b6d4';

function resolveCanvasAccent(container: HTMLElement | null): string {
  if (!container) return DEFAULT_ACCENT;
  return getComputedStyle(container).getPropertyValue('--color-accent-cyan').trim() || DEFAULT_ACCENT;
}

function drawAuthorNetworkFrame(
  ctx: CanvasRenderingContext2D,
  nodes: readonly AuthorGraphNode[],
  links: readonly AuthorGraphLink[],
  width: number,
  height: number,
  accent: string,
  activeId: string | null,
): void {
  ctx.clearRect(0, 0, width, height);

  for (const link of links) {
    const source = nodes[link.sourceIndex];
    const target = nodes[link.targetIndex];
    const dist = Math.hypot(target.x - source.x, target.y - source.y);
    const isHighlighted = activeId !== null && (source.id === activeId || target.id === activeId);
    if (dist >= 240 && !isHighlighted) continue;

    ctx.beginPath();
    ctx.lineWidth = isHighlighted ? 1.5 : 0.6;
    const alpha = isHighlighted ? 0.7 : Math.max(0.08, 0.24 * (1 - dist / 240));
    ctx.strokeStyle = isHighlighted ? accent : `rgba(148, 163, 184, ${alpha})`;
    ctx.moveTo(source.x, source.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
  }

  for (const node of nodes) {
    const isActive = node.id === activeId;
    ctx.beginPath();
    ctx.arc(node.x, node.y, isActive ? node.radius + 2.5 : node.radius, 0, Math.PI * 2);
    ctx.fillStyle = isActive ? '#ffffff' : accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = isActive ? 14 : 8;
    ctx.fill();
    ctx.shadowBlur = 0;

    if (isActive) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius + 6, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
}

function formatLinkCount(count: number, t: (key: string, options?: Record<string, unknown>) => string): string {
  if (count === 0) return t('authors.networkNoSharedTopics');
  if (count === 1) return t('authors.networkSharedTopicsOne');
  return t('authors.networkSharedTopics', { count });
}

interface AuthorNetworkIndexProps {
  readonly authors: readonly Author[];
  readonly linkCountById: ReadonlyMap<string, number>;
  readonly activeId: string | null;
  readonly onHighlight: (id: string | null) => void;
  readonly onSelect: (id: string) => void;
}

const AuthorNetworkIndex: React.FC<AuthorNetworkIndexProps> = ({
  authors,
  linkCountById,
  activeId,
  onHighlight,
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
          return (
            <li key={author.id}>
              <button
                type="button"
                data-navigation-focus-key={`author-network:${author.id}`}
                aria-label={t('authors.networkOpenProfile', { name: author.name })}
                onMouseEnter={() => onHighlight(author.id)}
                onMouseLeave={() => onHighlight(null)}
                onFocus={() => onHighlight(author.id)}
                onBlur={() => onHighlight(null)}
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
                    {formatLinkCount(linkCount, t)}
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
  const nodesRef = useRef<AuthorGraphNode[]>([]);
  const linksRef = useRef<AuthorGraphLink[]>([]);
  const activeIdRef = useRef<string | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({ width: 640, height: 350 });

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  const summaryModel = useMemo(
    () => buildAuthorNetworkModel(authors, viewportSize.width, viewportSize.height),
    [authors, viewportSize.width, viewportSize.height],
  );

  const activeAuthor = useMemo(
    () => authors.find((author) => author.id === activeId) ?? null,
    [authors, activeId],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const syncSize = () => {
      const nextWidth = Math.max(el.clientWidth || 640, 240);
      const nextHeight = Math.max(el.clientHeight || 350, 240);
      setViewportSize((prev) => (prev.width === nextWidth && prev.height === nextHeight
        ? prev
        : { width: nextWidth, height: nextHeight }));
    };
    syncSize();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(syncSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isVisible) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const { width, height } = viewportSize;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const accent = resolveCanvasAccent(containerRef.current);
    const model = buildAuthorNetworkModel(authors, width, height);
    stepAuthorNetworkPhysics(model.nodes, model.links, width, height, STATIC_SETTLE_STEPS);
    nodesRef.current = model.nodes;
    linksRef.current = model.links;

    if (reducedMotion) {
      drawAuthorNetworkFrame(ctx, model.nodes, model.links, width, height, accent, activeIdRef.current);
      return undefined;
    }

    let animationFrame = 0;
    const render = () => {
      stepAuthorNetworkPhysics(model.nodes, model.links, width, height, 1);
      drawAuthorNetworkFrame(ctx, model.nodes, model.links, width, height, accent, activeIdRef.current);
      animationFrame = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animationFrame);
  }, [authors, isVisible, reducedMotion, viewportSize]);

  useEffect(() => {
    if (!reducedMotion) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx || nodesRef.current.length === 0) return;
    drawAuthorNetworkFrame(
      ctx,
      nodesRef.current,
      linksRef.current,
      viewportSize.width,
      viewportSize.height,
      resolveCanvasAccent(containerRef.current),
      activeId,
    );
  }, [activeId, reducedMotion, viewportSize]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const hit = findAuthorNodeAtPoint(nodesRef.current, e.clientX - rect.left, e.clientY - rect.top);
    setActiveId(hit?.id ?? null);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const hit = findAuthorNodeAtPoint(nodesRef.current, e.clientX - rect.left, e.clientY - rect.top);
    if (hit) onSelect(hit.id);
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
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setActiveId(null)}
          onClick={handleCanvasClick}
          className={`block w-full h-full relative z-10 ${activeAuthor ? 'cursor-pointer' : 'cursor-crosshair'}`}
          role="img"
          aria-label={t('authors.graphLabel')}
        />
        {activeAuthor && (
          <div
            role="status"
            aria-live="polite"
            className="absolute top-4 left-4 right-4 sm:right-auto max-w-sm rounded-lg border border-accent-cyan/40 bg-slate-950/90 px-3.5 py-2.5 text-xs text-white shadow-lg backdrop-blur pointer-events-none z-20"
          >
            <div className="font-bold text-white">{activeAuthor.name}</div>
            <div className="mt-0.5 font-mono text-[11px] text-slate-300">
              {formatLinkCount(summaryModel.linkCountById.get(activeAuthor.id) ?? 0, t)}
            </div>
          </div>
        )}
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
        onHighlight={setActiveId}
        onSelect={onSelect}
      />
    </div>
  );
});
