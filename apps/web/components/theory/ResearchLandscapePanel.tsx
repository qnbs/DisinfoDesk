import React, { useId, useMemo, useState } from 'react';
import { ChevronDown, Compass, ExternalLink, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  filterResearchPortals,
  RESEARCH_LANDSCAPE_PORTALS,
  RESEARCH_PORTAL_CATEGORIES,
  type ResearchPortal,
  type ResearchPortalCategory,
} from '../../data/researchLandscape';
import type { Language } from '../../types';
import { toWebUrl } from '../../utils/sourceAttribution';
import { SECTION_HAIRLINE_CLASSES, SECTION_SURFACE_CLASS } from '../ui/Common';

type PortalCategoryFilter = 'all' | ResearchPortalCategory;

const PortalCard: React.FC<{ portal: ResearchPortal; language: Language }> = ({ portal, language }) => {
  const { t } = useTranslation();
  const safeHref = toWebUrl(portal.url);
  const scope = language === 'de' ? portal.scopeDe : portal.scopeEn;
  const caution = language === 'de' ? portal.cautionDe : portal.cautionEn;

  return (
    <li className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3.5 transition-colors hover:border-slate-700 motion-reduce:transition-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {safeHref ? (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-slate-100 underline-offset-2 hover:text-accent-cyan hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
          >
            <span>{portal.name}</span>
            <ExternalLink size={12} aria-hidden="true" className="shrink-0 text-slate-400" />
          </a>
        ) : (
          <span className="font-medium text-slate-100">{portal.name}</span>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded border border-slate-700 bg-slate-950/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-300 uppercase">
            {t(`detail.landscape.categories.${portal.category}`)}
          </span>
          <span className="rounded border border-slate-800 bg-slate-950/50 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 uppercase">
            {t(`detail.landscape.access.${portal.access}`)}
          </span>
        </div>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{scope}</p>
      <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{caution}</p>
    </li>
  );
};

interface CategoryChipsProps {
  readonly selected: PortalCategoryFilter;
  readonly onSelect: (next: PortalCategoryFilter) => void;
}

const CategoryChips: React.FC<CategoryChipsProps> = ({ selected, onSelect }) => {
  const { t } = useTranslation();
  const options: readonly PortalCategoryFilter[] = ['all', ...RESEARCH_PORTAL_CATEGORIES];

  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('detail.landscape.filterLabel')}>
      {options.map((cat) => {
        const active = selected === cat;
        return (
          <button
            key={cat}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(cat)}
            className={`min-h-11 rounded-lg border px-3 py-1.5 font-mono text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
              active
                ? 'border-accent-cyan/60 bg-accent-cyan/15 text-accent-cyan'
                : 'border-slate-800 bg-slate-950/50 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            {cat === 'all' ? t('detail.landscape.allCategories') : t(`detail.landscape.categories.${cat}`)}
          </button>
        );
      })}
    </div>
  );
};

/**
 * Collapsible Pluralistic Research Candidate Registry (#400, #401, #221).
 * Surfaces 32 unqualified discovery portals with identical claim-level caution notices
 * across institutional, investigative, scholarly, and alternative archives — zero network calls.
 */
export const ResearchLandscapePanel: React.FC<{ language: Language }> = ({ language }) => {
  const { t } = useTranslation();
  const headingId = useId();
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<PortalCategoryFilter>('all');
  const [query, setQuery] = useState('');

  const visiblePortals = useMemo(
    () => filterResearchPortals(category, query, language),
    [category, query, language],
  );

  return (
    <section aria-labelledby={headingId} className={`${SECTION_SURFACE_CLASS} p-5 md:p-6`}>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r ${SECTION_HAIRLINE_CLASSES.purple}`}
      />
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-11 w-full items-center justify-between gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-accent-purple/30 bg-accent-purple/10 text-accent-purple"
          >
            <Compass size={17} />
          </span>
          <span className="min-w-0">
            <span className="block font-mono text-[10px] font-bold tracking-[0.16em] text-slate-400 uppercase">
              {t('detail.landscape.eyebrow')}
            </span>
            <span id={headingId} className="flex flex-wrap items-center gap-2 font-display text-base font-semibold text-white">
              <span>{t('detail.landscape.title')}</span>
              <span className="rounded-full border border-accent-purple/35 bg-accent-purple/10 px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-accent-purple">
                {RESEARCH_LANDSCAPE_PORTALS.length}
              </span>
            </span>
          </span>
        </span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={`shrink-0 text-slate-400 transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div id={panelId} className="mt-4 space-y-4 border-t border-slate-800/80 pt-4">
          <p role="note" className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs leading-relaxed text-slate-300">
            {t('detail.landscape.disclaimer')}
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search size={14} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label={t('detail.landscape.searchPlaceholder')}
                placeholder={t('detail.landscape.searchPlaceholder')}
                className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950 py-2 pr-3 pl-9 font-mono text-xs text-white placeholder-slate-400 focus:border-accent-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
              />
            </div>
            <p className="shrink-0 font-mono text-xs tabular-nums text-slate-400">
              {t('detail.landscape.count', {
                shown: visiblePortals.length,
                total: RESEARCH_LANDSCAPE_PORTALS.length,
              })}
            </p>
          </div>

          <CategoryChips selected={category} onSelect={setCategory} />

          {visiblePortals.length > 0 ? (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {visiblePortals.map((portal) => (
                <PortalCard key={portal.id} portal={portal} language={language} />
              ))}
            </ul>
          ) : (
            <p className="rounded-lg border border-slate-800/80 bg-slate-900/40 p-4 text-xs text-slate-300">
              {t('detail.landscape.noMatches')}
            </p>
          )}
        </div>
      )}
    </section>
  );
};
