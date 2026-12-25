import React from 'react';
import { AlertTriangle, ArrowUpRight, Clock, Link2, MessageSquare, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { Theory } from '../../types';
import { cn } from '../ui/Common';
import { useAskInChat } from '../useAskInChat';

interface NarrativeDossierCardProps {
  theory: Theory;
  isExtreme: boolean;
  relatedCount: number;
}

const TIER_STYLES = {
  extreme: {
    card: 'border-red-900/60 hover:border-red-500/50 hover:shadow-[0_0_28px_rgba(239,68,68,0.14)]',
    accent: 'bg-gradient-to-r from-red-500/80 via-red-400/40 to-transparent',
    badge: '[--appearance-tier-ink:var(--dd-tier-extreme)]',
    Icon: ShieldAlert,
  },
  high: {
    card: 'border-orange-900/50 hover:border-orange-400/50 hover:shadow-[0_0_28px_rgba(249,115,22,0.12)]',
    accent: 'bg-gradient-to-r from-orange-400/80 via-amber-400/40 to-transparent',
    badge: '[--appearance-tier-ink:var(--dd-tier-high)]',
    Icon: AlertTriangle,
  },
} as const;

const DossierTags: React.FC<{ tags: readonly string[]; relatedCount: number }> = ({ tags, relatedCount }) => {
  const { t } = useTranslation();
  const visibleTags = tags.slice(0, 4);
  if (visibleTags.length === 0 && relatedCount === 0) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-1.5">
      {visibleTags.map((tag) => (
        <span
          key={tag}
          className="rounded border border-slate-700/80 bg-slate-950/70 px-2 py-0.5 font-mono text-[10px] text-slate-300"
        >
          #{tag}
        </span>
      ))}
      {relatedCount > 0 && (
        <span className="inline-flex items-center gap-1 rounded border border-slate-700/60 bg-slate-950/50 px-2 py-0.5 font-mono text-[10px] text-accent-cyan">
          <Link2 size={10} aria-hidden="true" />
          {t('dangerPage.related', { count: relatedCount })}
        </span>
      )}
    </div>
  );
};

/**
 * Cyber-intelligence dossier card for a consequential narrative (#379).
 * Uses only real catalog fields (title, tier, category, originYear, shortDescription, tags, resolved linked count).
 */
export const NarrativeDossierCard: React.FC<NarrativeDossierCardProps> = ({ theory, isExtreme, relatedCount }) => {
  const { id, title, shortDescription, category, dangerLevel, originYear, tags } = theory;
  const { t } = useTranslation();
  const askInChat = useAskInChat();
  const style = isExtreme ? TIER_STYLES.extreme : TIER_STYLES.high;
  const TierIcon = style.Icon;

  return (
    <li
      className={cn(
        'group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-slate-900/60 p-5 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5',
        style.card,
      )}
    >
      <span aria-hidden="true" className={cn('absolute inset-x-0 top-0 h-0.5', style.accent)} />

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {dangerLevel && (
            <span
              className={cn(
                'appearance-tier-badge inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase',
                style.badge,
              )}
            >
              <TierIcon size={11} aria-hidden="true" />
              {dangerLevel}
            </span>
          )}
          {originYear && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
              <Clock size={11} aria-hidden="true" />
              {originYear}
            </span>
          )}
        </div>

        <h2 className="mt-3 font-display text-lg font-bold tracking-tight text-white">
          <Link
            to={`/archive/${id}`}
            className="outline-none transition-colors hover:text-accent-cyan focus-visible:text-accent-cyan focus-visible:underline"
          >
            {title}
          </Link>
        </h2>

        <p className="mt-1 font-mono text-xs text-slate-400">{category}</p>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">{shortDescription}</p>
        <DossierTags tags={tags} relatedCount={relatedCount} />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
        <Link
          to={`/archive/${id}`}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800/70 hover:text-white"
        >
          {t('dangerPage.openDossier')}
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>

        <button
          type="button"
          onClick={() => askInChat(id, t('dangerPage.question', { title }))}
          aria-label={`${t('dangerPage.ask')}: ${title}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-accent-cyan/30 bg-accent-cyan/5 px-3 text-xs font-medium text-accent-cyan transition-colors hover:border-accent-cyan/60 hover:bg-accent-cyan/10"
        >
          <MessageSquare size={14} aria-hidden="true" />
          {t('dangerPage.ask')}
        </button>
      </div>

      <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-2 w-2 border-t border-l border-slate-600/60" />
      <span aria-hidden="true" className="pointer-events-none absolute right-0 bottom-0 h-2 w-2 border-r border-b border-slate-600/60" />
    </li>
  );
};
