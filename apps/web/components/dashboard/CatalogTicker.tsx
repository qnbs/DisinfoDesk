import React from 'react';
import { Database } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Theory } from '../../types';
import { cn } from '../ui/Common';
import { useReducedMotion } from '../ui/useReducedMotion';

const SEPARATOR = '   ///   ';

/**
 * The titles of the catalog scroll past, as the feed of the original console did, but with real entries and without
 * "live" (#302). The line runs twice, so the loop has no seam; it stands still with reduced motion and pauses on hover.
 */
export const CatalogTicker: React.FC<{ theories: readonly Theory[] }> = ({ theories }) => {
  const { t } = useTranslation();
  const still = useReducedMotion();
  if (theories.length === 0) return null;
  const line = theories.map(({ title, originYear }) => (originYear ? `${originYear} · ${title}` : title)).join(SEPARATOR) + SEPARATOR;
  return (
    <div className="mt-6 flex animate-fade-in items-center gap-3 overflow-hidden rounded-lg border border-slate-800/80 bg-slate-950/70 px-3 py-2 font-mono text-[11px]">
      <p className="flex shrink-0 items-center gap-1.5 font-semibold tracking-widest text-accent-cyan uppercase">
        <Database size={12} aria-hidden="true" />
        {t('dashboard.ticker.label')}
        <span className="sr-only">{t('dashboard.ticker.description', { count: theories.length })}</span>
      </p>
      <div aria-hidden="true" className="min-w-0 flex-1 overflow-hidden">
        <p
          className={cn('inline-block whitespace-nowrap text-slate-400 hover:[animation-play-state:paused]', !still && 'animate-ticker')}
          style={still ? undefined : { animationDuration: `${Math.max(90, theories.length * 4)}s` }}
        >
          {line}
          {line}
        </p>
      </div>
    </div>
  );
};
