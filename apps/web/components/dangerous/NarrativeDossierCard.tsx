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
}

/**
 * Cyber-intelligence dossier card for a consequential narrative (#379).
 * Uses only real catalog fields (title, tier, category, originYear, shortDescription, tags, relatedIds).
 */
export const NarrativeDossierCard: React.FC<NarrativeDossierCardProps> = ({ theory, isExtreme }) => {
  const { id, title, shortDescription, category, dangerLevel, originYear, tags, relatedIds } = theory;
  const { t } = useTranslation();
  const askInChat = useAskInChat();
  const visibleTags = tags.slice(0, 4);
  const relatedCount = relatedIds?.length ?? 0;

  return (
    <li
      className={cn(
        'group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-slate-900/60 p-5 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5',
        isExtreme
          ? 'border-red-900/60 hover:border-red-500/50 hover:shadow-[0_0_28px_rgba(239,68,68,0.14)]'
          : 'border-orange-900/50 hover:border-orange-400/50 hover:shadow-[0_0_28px_rgba(249,115,22,0.12)]',
      )}
    >
      {/* Top accent line */}
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-x-0 top-0 h-0.5',
          isExtreme
            ? 'bg-gradient-to-r from-red-500/80 via-red-400/40 to-transparent'
            : 'bg-gradient-to-r from-orange-400/80 via-amber-400/40 to-transparent',
        )}
      />

      <div>
        {/* Tier badge + real metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase',
              isExtreme
                ? 'border-red-500/40 bg-red-950/60 text-red-300'
                : 'border-orange-500/40 bg-orange-950/50 text-orange-300',
            )}
          >
            {isExtreme ? <ShieldAlert size={11} aria-hidden="true" /> : <AlertTriangle size={11} aria-hidden="true" />}
            {dangerLevel}
          </span>
          {originYear && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
              <Clock size={11} aria-hidden="true" />
              {originYear}
            </span>
          )}
        </div>

        {/* Title (primary link to full dossier) */}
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

        {/* Real catalog tags + linked entry count */}
        {(visibleTags.length > 0 || relatedCount > 0) && (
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
        )}
      </div>

      {/* Actions */}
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
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-accent-cyan/30 bg-cyan-950/20 px-3 text-xs font-medium text-accent-cyan transition-colors hover:border-accent-cyan/60 hover:bg-cyan-950/40"
        >
          <MessageSquare size={14} aria-hidden="true" />
          {t('dangerPage.ask')}
        </button>
      </div>

      {/* Subtle corner brackets matching CommandDeck */}
      <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-2 w-2 border-t border-l border-slate-600/60" />
      <span aria-hidden="true" className="pointer-events-none absolute right-0 bottom-0 h-2 w-2 border-r border-b border-slate-600/60" />
    </li>
  );
};
