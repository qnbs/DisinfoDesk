import React, { useEffect, useRef } from 'react';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCommandPalette } from '../hooks/useCommandPalette';
import type { PaletteGroupId } from '../utils/commandRegistry';
import { Badge } from './ui/Common';
import {
  groupIcon,
  optionDomId,
  renderHighlightedText,
  type PaletteDisplayItem,
} from './search/omniSearchHelpers';
import {
  EmptyResults,
  SearchFooter,
  SearchHeader,
  StatusBanner,
} from './search/OmniSearchParts';

interface ResultRowProps {
  readonly item: PaletteDisplayItem;
  readonly highlightQuery: string;
  readonly isSelected: boolean;
  readonly index: number;
  readonly onHover: (index: number) => void;
  readonly onSelect: (item: PaletteDisplayItem) => void;
  readonly t: ReturnType<typeof useTranslation>['t'];
}

const ResultBadges: React.FC<{
  readonly item: PaletteDisplayItem;
  readonly t: ReturnType<typeof useTranslation>['t'];
}> = ({ item, t }) => (
  <>
    {item.kind === 'ACTION' && (
      <Badge
        label={item.isContextual ? t('search.badgeView') : t('search.badgeCmd')}
        className="border-slate-700 px-1.5 py-0 text-[9px] text-slate-300"
      />
    )}
    {item.isCurrent && (
      <Badge
        label={item.kind === 'NAV' ? t('search.status.currentRoute') : t('search.status.active')}
        className="border-accent-cyan/40 bg-accent-cyan/10 px-1.5 py-0 text-[9px] text-accent-cyan"
      />
    )}
  </>
);

const ResultRow: React.FC<ResultRowProps> = ({ item, highlightQuery, isSelected, index, onHover, onSelect, t }) => {
  const rowRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isSelected) rowRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [isSelected]);

  const rowTone = isSelected
    ? 'border-l-accent-cyan bg-slate-900 text-white shadow-md'
    : 'border-l-transparent text-slate-300 hover:bg-slate-900/60 hover:text-white';
  const iconTone = isSelected
    ? 'border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan'
    : 'border-slate-800 bg-slate-950 text-slate-300';

  return (
    <button
      ref={rowRef}
      type="button"
      tabIndex={-1}
      role="option"
      id={optionDomId(item)}
      aria-selected={isSelected}
      onClick={() => onSelect(item)}
      onMouseEnter={() => onHover(index)}
      className={`group relative flex min-h-11 w-full items-center justify-between gap-3 overflow-hidden rounded-lg border-l-2 px-3 py-2.5 text-left font-mono transition-colors ${rowTone}`}
    >
      {isSelected && <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-accent-cyan/5 motion-reduce:hidden" />}
      <div className="relative z-10 flex min-w-0 items-center gap-3.5">
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors ${iconTone}`}>
          {item.icon}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-wide">
            <span className="truncate">{renderHighlightedText(item.title, highlightQuery)}</span>
            <ResultBadges item={item} t={t} />
          </div>
          <div className={`truncate text-[11px] ${isSelected ? 'text-accent-cyan' : 'text-slate-400'}`}>
            {item.subtitle}
          </div>
        </div>
      </div>
      {isSelected && <ChevronRight size={15} aria-hidden="true" className="relative z-10 shrink-0 text-accent-cyan" />}
    </button>
  );
};

const GROUP_LABEL_KEY: Readonly<Record<PaletteGroupId, string>> = {
  CONTEXT: 'search.groups.context',
  RECENT: 'search.groups.recent',
  COMMANDS: 'search.groups.commands',
  NAVIGATION: 'search.groups.navigation',
  DATABASE: 'search.groups.database',
};

const OmniSearchModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const {
    dialogRef,
    inputRef,
    query,
    highlightQuery,
    groups,
    flatResults,
    safeSelectedIndex,
    setSelectedIndex,
    isExporting,
    actionError,
    handleQueryChange,
    handleSelect,
    handleKeyDown,
    handleDialogKeyDown,
    t,
  } = useCommandPalette(isOpen, onClose);

  const activeItem = safeSelectedIndex >= 0 ? flatResults[safeSelectedIndex] : undefined;
  const activeOptionId = activeItem ? optionDomId(activeItem) : undefined;
  let runningIndex = 0;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-slate-950/75 px-2 pt-[calc(1rem+env(safe-area-inset-top))] backdrop-blur-md animate-fade-in motion-reduce:animate-none md:px-4 md:pt-[12vh]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('search.ariaLabel')}
      data-omnisearch-dialog="true"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onKeyDown={handleDialogKeyDown}
        className="flex max-h-[78dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-700/90 bg-[var(--dd-color-surface)] shadow-[0_24px_80px_rgba(0,0,0,0.75)] ring-1 ring-accent-cyan/20 outline-none animate-fade-in-scale motion-reduce:animate-none md:max-h-[70vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <SearchHeader
          inputRef={inputRef}
          query={query}
          activeOptionId={activeOptionId}
          onQueryChange={handleQueryChange}
          onKeyDown={handleKeyDown}
          onDismiss={onClose}
          t={t}
        />
        <StatusBanner isBusy={isExporting} errorMessage={actionError} t={t} />
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {flatResults.length === 0
            ? t('search.status.noResultsAnnounce')
            : t('search.status.resultsCount', { count: flatResults.length })}
        </p>
        <div
          id="omnisearch-listbox"
          role="listbox"
          aria-label={t('search.resultsLabel')}
          className="custom-scrollbar flex-1 overflow-y-auto overscroll-contain bg-[var(--dd-color-surface)]"
        >
          {flatResults.length === 0 ? (
            <EmptyResults t={t} />
          ) : (
            <div className="space-y-4 p-2.5">
              {groups.map((group) => (
                <div key={group.id} role="group" aria-labelledby={`omnisearch-group-${group.id}`}>
                  <div
                    id={`omnisearch-group-${group.id}`}
                    className="mb-1.5 flex items-center gap-2 px-2 font-mono text-[10px] font-bold tracking-widest text-slate-300 uppercase"
                  >
                    {groupIcon(group.id)}
                    <span>{t(GROUP_LABEL_KEY[group.id])}</span>
                  </div>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const idx = runningIndex++;
                      return (
                        <ResultRow
                          key={`${group.id}-${item.kind}-${item.id}`}
                          item={item}
                          highlightQuery={highlightQuery}
                          isSelected={idx === safeSelectedIndex}
                          index={idx}
                          onHover={setSelectedIndex}
                          onSelect={handleSelect}
                          t={t}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <SearchFooter resultCount={flatResults.length} activeItem={activeItem} t={t} />
      </div>
    </div>
  );
};

export const OmniSearch: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;
  return <OmniSearchModal isOpen={isOpen} onClose={onClose} />;
};
