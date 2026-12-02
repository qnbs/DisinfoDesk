import React from 'react';
import { AlertTriangle, Layers, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../ui/Common';

export interface CategoryBucket {
  category: string;
  count: number;
}

interface ThreatSummaryDeckProps {
  totalCount: number;
  extremeCount: number;
  highCount: number;
  extremeLevel: string;
  highLevel: string;
  activeLevel: string;
  onSelectLevel: (level: string) => void;
  categories: readonly CategoryBucket[];
  activeCategory: string;
  onSelectCategory: (category: string) => void;
}

/**
 * Real-data telemetry deck for consequential narratives (#379).
 * Every figure is a direct integer count from the shipped catalog — no invented indices or percentages.
 */
export const ThreatSummaryDeck: React.FC<ThreatSummaryDeckProps> = ({
  totalCount,
  extremeCount,
  highCount,
  extremeLevel,
  highLevel,
  activeLevel,
  onSelectLevel,
  categories,
  activeCategory,
  onSelectCategory,
}) => {
  const { t } = useTranslation();
  const maxCategoryCount = Math.max(1, ...categories.map((bucket) => bucket.count));

  const toggleLevel = (target: string) => {
    onSelectLevel(activeLevel === target ? '' : target);
  };

  return (
    <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: real count tiles */}
      <div className="grid grid-cols-2 gap-3 lg:col-span-5">
        <button
          type="button"
          aria-pressed={activeLevel === ''}
          onClick={() => onSelectLevel('')}
          className={cn(
            'group relative flex flex-col justify-between rounded-2xl border p-4 text-left backdrop-blur-sm transition-all duration-200 focus-visible:ring-2 focus-visible:ring-accent-cyan outline-none',
            activeLevel === ''
              ? 'border-accent-cyan/60 bg-cyan-950/25 shadow-[0_0_24px_rgba(6,182,212,0.14)]'
              : 'border-slate-800 bg-slate-900/50 hover:border-slate-600',
          )}
        >
          <span className="font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            {t('dangerPage.stats.total')}
          </span>
          <span className="mt-2 font-display text-3xl font-black tracking-tight text-white">
            {totalCount}
          </span>
          <span aria-hidden="true" className="absolute top-0 left-0 h-2 w-2 border-t border-l border-accent-cyan/50" />
          <span aria-hidden="true" className="absolute right-0 bottom-0 h-2 w-2 border-r border-b border-accent-cyan/50" />
        </button>

        <div className="relative flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/50 p-4 backdrop-blur-sm">
          <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            <Layers size={12} aria-hidden="true" className="text-accent-purple" />
            {t('dangerPage.stats.categories')}
          </span>
          <span className="mt-2 font-display text-3xl font-black tracking-tight text-slate-100">
            {categories.length}
          </span>
        </div>

        <button
          type="button"
          aria-pressed={activeLevel === extremeLevel}
          onClick={() => toggleLevel(extremeLevel)}
          className={cn(
            'group relative flex flex-col justify-between rounded-2xl border p-4 text-left backdrop-blur-sm transition-all duration-200 focus-visible:ring-2 focus-visible:ring-red-400 outline-none',
            activeLevel === extremeLevel
              ? 'border-red-400/70 bg-red-950/40 shadow-[0_0_24px_rgba(239,68,68,0.18)]'
              : 'border-red-900/50 bg-slate-900/50 hover:border-red-500/60',
          )}
        >
          <span className="flex items-start gap-1.5 font-mono text-[10px] font-bold tracking-wider text-red-300 uppercase">
            <ShieldAlert size={12} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span className="min-w-0 [overflow-wrap:anywhere] hyphens-auto">{t('dangerPage.stats.extreme')}</span>
          </span>
          <span className="mt-2 font-display text-3xl font-black tracking-tight text-red-300">
            {extremeCount}
          </span>
          <span aria-hidden="true" className="absolute top-0 left-0 h-2 w-2 border-t border-l border-red-400/60" />
          <span aria-hidden="true" className="absolute right-0 bottom-0 h-2 w-2 border-r border-b border-red-400/60" />
        </button>

        <button
          type="button"
          aria-pressed={activeLevel === highLevel}
          onClick={() => toggleLevel(highLevel)}
          className={cn(
            'group relative flex flex-col justify-between rounded-2xl border p-4 text-left backdrop-blur-sm transition-all duration-200 focus-visible:ring-2 focus-visible:ring-orange-400 outline-none',
            activeLevel === highLevel
              ? 'border-orange-400/70 bg-orange-950/35 shadow-[0_0_24px_rgba(249,115,22,0.18)]'
              : 'border-orange-900/50 bg-slate-900/50 hover:border-orange-500/60',
          )}
        >
          <span className="flex items-start gap-1.5 font-mono text-[10px] font-bold tracking-wider text-orange-300 uppercase">
            <AlertTriangle size={12} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span className="min-w-0 [overflow-wrap:anywhere] hyphens-auto">{t('dangerPage.stats.high')}</span>
          </span>
          <span className="mt-2 font-display text-3xl font-black tracking-tight text-orange-300">
            {highCount}
          </span>
          <span aria-hidden="true" className="absolute top-0 left-0 h-2 w-2 border-t border-l border-orange-400/60" />
          <span aria-hidden="true" className="absolute right-0 bottom-0 h-2 w-2 border-r border-b border-orange-400/60" />
        </button>
      </div>

      {/* Right: interactive category distribution */}
      <div className="relative rounded-2xl border border-slate-800 bg-slate-900/50 p-4 backdrop-blur-sm lg:col-span-7">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            {t('dangerPage.breakdownTitle')}
          </p>
          {activeCategory && (
            <button
              type="button"
              onClick={() => onSelectCategory('')}
              className="font-mono text-[11px] text-accent-cyan hover:underline"
            >
              {t('dangerPage.allCategories')}
            </button>
          )}
        </div>
        <div className="space-y-2">
          {categories.map(({ category, count }) => {
            const isSelected = activeCategory === category;
            const widthRatio = Math.max(8, Math.round((count / maxCategoryCount) * 100));
            return (
              <button
                key={category}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectCategory(isSelected ? '' : category)}
                className={cn(
                  'w-full rounded-lg border px-3 py-2 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan',
                  isSelected
                    ? 'border-accent-cyan/60 bg-cyan-950/30'
                    : 'border-slate-800/80 bg-slate-950/50 hover:border-slate-700',
                )}
              >
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className={cn('truncate font-medium', isSelected ? 'text-white' : 'text-slate-200')}>
                    {category}
                  </span>
                  <span className="shrink-0 font-mono text-xs font-bold text-accent-cyan">
                    {count}
                  </span>
                </div>
                <div aria-hidden="true" className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-300',
                      isSelected
                        ? 'bg-gradient-to-r from-accent-cyan to-accent-purple'
                        : 'bg-gradient-to-r from-red-500/80 to-orange-400/80',
                    )}
                    style={{ width: `${widthRatio}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
