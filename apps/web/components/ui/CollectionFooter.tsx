import React from 'react';
import { ArrowDownCircle, ArrowUp, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useContinuousCollection } from '@/hooks/useContinuousCollection';
import { Button } from './Common';
import { useReducedMotion } from './useReducedMotion';

export interface CollectionFooterProps {
  readonly loadedCount: number;
  readonly totalCount: number;
  readonly hasMore: boolean;
  readonly loadMoreLabel: string;
  readonly onLoadMore: () => void;
  readonly initialBatchSize?: number;
  readonly scrollContainerRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Shared continuous-browsing footer for local catalog collections (#472).
 * Auto-advances on user scroll intent while preserving an accessible manual fallback,
 * concise progress telemetry, calm end-of-catalog confirmation, and reduced-motion back-to-top.
 */
export const CollectionFooter: React.FC<CollectionFooterProps> = ({
  loadedCount,
  totalCount,
  hasMore,
  loadMoreLabel,
  onLoadMore,
  initialBatchSize = 12,
  scrollContainerRef,
}) => {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const { sentinelRef, scrollToTop } = useContinuousCollection({
    enabled: totalCount > initialBatchSize,
    hasMore,
    loadedCount,
    onLoadMore,
    scrollContainerRef,
  });

  if (totalCount === 0) return null;

  const clampedLoaded = Math.min(loadedCount, totalCount);
  const progressPct = Math.round((clampedLoaded / totalCount) * 100);
  const showBackToTop = clampedLoaded > initialBatchSize;
  const showEndNotice = !hasMore && totalCount > initialBatchSize;

  return (
    <div
      ref={sentinelRef}
      data-collection-sentinel="true"
      className="mt-10 flex flex-col items-center gap-4 border-t border-slate-800/70 pt-6"
    >
      <div className="flex w-full max-w-md flex-col items-center gap-2">
        <div className="flex w-full items-center justify-between font-mono text-[11px] text-slate-300">
          <span>{t('list.continuous.progress', { loaded: clampedLoaded, total: totalCount })}</span>
          <span className="text-slate-400">{progressPct}%</span>
        </div>
        <div
          aria-hidden="true"
          className="h-1 w-full overflow-hidden rounded-full bg-slate-800/90"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-accent-cyan to-accent-purple transition-all duration-300 motion-reduce:transition-none"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {hasMore && (
        <div className="flex flex-col items-center gap-2">
          <Button
            variant="secondary"
            onClick={onLoadMore}
            className="w-full min-w-[200px] border-slate-700 bg-slate-900 py-3 hover:border-accent-cyan md:w-auto"
            icon={<ArrowDownCircle size={16} aria-hidden="true" />}
          >
            {loadMoreLabel}
          </Button>
          <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
            {t('list.continuous.scrollHint')}
          </p>
        </div>
      )}

      {showEndNotice && (
        <p
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/70 px-3.5 py-1.5 font-mono text-[11px] text-slate-300"
        >
          <CheckCircle2 size={14} aria-hidden="true" className="text-accent-cyan" />
          <span>{t('list.continuous.endOfCatalog', { total: totalCount })}</span>
        </p>
      )}

      {showBackToTop && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => scrollToTop(reducedMotion)}
          icon={<ArrowUp size={14} aria-hidden="true" />}
        >
          {t('list.continuous.backToTop')}
        </Button>
      )}
    </div>
  );
};
