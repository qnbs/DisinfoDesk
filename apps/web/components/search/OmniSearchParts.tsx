import React from 'react';
import type { TFunction } from 'i18next';
import { AlertTriangle, Check, Cpu, Search, X } from 'lucide-react';
import { APP_VERSION } from '@/config/appInfo';
import type { PaletteDisplayItem } from './omniSearchHelpers';

interface SearchHeaderProps {
  readonly inputRef: React.RefObject<HTMLInputElement | null>;
  readonly query: string;
  readonly activeOptionId?: string;
  readonly onQueryChange: (value: string) => void;
  readonly onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  readonly onDismiss: () => void;
  readonly t: TFunction;
}

export const SearchHeader: React.FC<SearchHeaderProps> = ({
  inputRef,
  query,
  activeOptionId,
  onQueryChange,
  onKeyDown,
  onDismiss,
  t,
}) => (
  <div className="relative flex items-center gap-3 overflow-hidden border-b border-slate-800 bg-[var(--dd-color-surface)] px-4 py-3.5">
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent-cyan/70 to-transparent" />
    <span aria-hidden="true" className="hidden font-mono text-base font-bold text-accent-cyan sm:inline">{'>'}</span>
    <Search size={18} aria-hidden="true" className="shrink-0 text-accent-cyan sm:hidden" />
    <input
      ref={inputRef}
      type="text"
      role="combobox"
      aria-expanded={true}
      aria-controls="omnisearch-listbox"
      aria-autocomplete="list"
      aria-activedescendant={activeOptionId}
      aria-label={t('search.ariaLabel')}
      placeholder={t('search.placeholder')}
      value={query}
      onChange={(e) => onQueryChange(e.target.value)}
      onKeyDown={onKeyDown}
      autoComplete="off"
      spellCheck={false}
      className="min-w-0 flex-1 rounded bg-transparent px-1.5 py-0.5 font-mono text-base tracking-wide text-white placeholder-slate-400 outline-none md:text-lg"
    />
    <div className="flex shrink-0 items-center gap-2">
      {!query && (
        <div className="hidden items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-300 md:flex">
          <span>{t('search.hints.tryPrefix')}</span>
          <span className="font-bold text-accent-cyan">/</span>
          <span>{t('search.hints.trySuffix')}</span>
        </div>
      )}
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t('search.hints.close')}
        className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-transparent text-slate-300 outline-none transition-colors hover:border-slate-700 hover:bg-slate-800 hover:text-white focus-visible:ring-2 focus-visible:ring-accent-cyan"
      >
        <kbd className="hidden rounded border border-slate-700 px-1.5 py-0.5 font-mono text-[10px] md:inline">ESC</kbd>
        <X size={18} aria-hidden="true" className="md:hidden" />
      </button>
    </div>
  </div>
);

interface StatusBannerProps {
  readonly isBusy: boolean;
  readonly errorMessage: string | null;
  readonly t: TFunction;
}

export const StatusBanner: React.FC<StatusBannerProps> = ({ isBusy, errorMessage, t }) => {
  if (!isBusy && !errorMessage) return null;
  return (
    <div
      role={errorMessage ? 'alert' : 'status'}
      className={`flex items-center gap-2 border-b px-4 py-2 font-mono text-xs ${
        errorMessage
          ? 'border-red-500/40 bg-red-950/70 text-red-200'
          : 'border-accent-cyan/30 bg-slate-900 text-accent-cyan'
      }`}
    >
      {errorMessage ? <AlertTriangle size={14} aria-hidden="true" className="shrink-0" /> : <Check size={14} aria-hidden="true" className="shrink-0 animate-pulse" />}
      <span>{errorMessage ?? t('search.status.exporting')}</span>
    </div>
  );
};

interface EmptyResultsProps {
  readonly t: TFunction;
}

export const EmptyResults: React.FC<EmptyResultsProps> = ({ t }) => (
  <div className="flex flex-col items-center justify-center px-6 py-12 text-center text-slate-400">
    <Search size={30} aria-hidden="true" className="mb-3 text-slate-400" />
    <p className="font-mono text-xs font-bold tracking-widest uppercase text-slate-300">{t('search.noResults')}</p>
    <p className="mt-1.5 max-w-sm font-mono text-[11px] text-slate-400">{t('search.noResultsHint')}</p>
  </div>
);

interface SearchFooterProps {
  readonly resultCount: number;
  readonly activeItem?: PaletteDisplayItem;
  readonly t: TFunction;
}

export const SearchFooter: React.FC<SearchFooterProps> = ({ resultCount, activeItem, t }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-[var(--dd-color-surface)] px-4 py-2 font-mono text-[10px] text-slate-400">
    <div className="flex items-center gap-3">
      <span className="flex items-center gap-1.5 font-semibold text-slate-300">
        <Cpu size={11} aria-hidden="true" className="text-accent-cyan" />
        {t('search.footerLeft', { version: APP_VERSION })}
      </span>
      <span className="hidden items-center gap-2 text-slate-400 md:inline-flex">
        <span>↑↓ {t('search.hints.navigate')}</span>
        <span>·</span>
        <span>↵ {t('search.hints.execute')}</span>
        <span>·</span>
        <span>/ {t('search.hints.commands')}</span>
      </span>
    </div>
    <div className="flex items-center gap-3">
      {activeItem && (
        <span className="hidden max-w-[160px] truncate uppercase text-slate-400 sm:inline">
          {t('search.hints.target')}: {activeItem.id}
        </span>
      )}
      <span className="font-bold uppercase text-slate-300">
        {resultCount} {t('search.hints.nodes')}
      </span>
    </div>
  </div>
);
