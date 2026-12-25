import React, { useMemo, useState } from 'react';
import { Info, RotateCcw, Search, ShieldAlert, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppSelector } from '../store/hooks';
import { selectAllTheories } from '../store/slices/theoriesSlice';
import { DangerLevel, DangerLevelEn, type Language, type Theory } from '../types';
import { countLinkedTheories } from '../utils/theoryCatalog';
import { NarrativeDossierCard } from './dangerous/NarrativeDossierCard';
import { ThreatSummaryDeck, type CategoryBucket } from './dangerous/ThreatSummaryDeck';
import { Button, CyberSelect, PageFrame, PageHeader } from './ui/Common';

interface LevelPair {
  readonly extreme: string;
  readonly high: string;
}

interface FilterCriteria {
  readonly level: string;
  readonly category: string;
  readonly query: string;
}

/** The two highest levels, by the names that the data of each language uses. */
const LEVELS: Record<Language, LevelPair> = {
  de: { extreme: DangerLevel.EXTREME, high: DangerLevel.HIGH },
  en: { extreme: DangerLevelEn.EXTREME, high: DangerLevelEn.HIGH },
};

function matchesQuery(theory: Theory, query: string): boolean {
  if (!query) return true;
  return (
    theory.title.toLowerCase().includes(query) ||
    theory.shortDescription.toLowerCase().includes(query) ||
    theory.category.toLowerCase().includes(query) ||
    theory.tags.some((tag) => tag.toLowerCase().includes(query))
  );
}

function buildCategoryBuckets(entries: readonly Theory[], language: Language): CategoryBucket[] {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    counts.set(entry.category, (counts.get(entry.category) ?? 0) + 1);
  }
  const { compare } = new Intl.Collator(language);
  return [...counts.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || compare(a.category, b.category));
}

function filterConsequential(consequential: readonly Theory[], criteria: FilterCriteria): Theory[] {
  return consequential.filter((theory) => {
    if (criteria.level && theory.dangerLevel !== criteria.level) return false;
    if (criteria.category && theory.category !== criteria.category) return false;
    return matchesQuery(theory, criteria.query);
  });
}

const FilterToolbar: React.FC<{
  search: string;
  onSearchChange: (value: string) => void;
  activeLevel: string;
  levels: readonly [string, string];
  onLevelChange: (value: string) => void;
  resultCount: number;
  hasFilters: boolean;
  onReset: () => void;
}> = ({ search, onSearchChange, activeLevel, levels, onLevelChange, resultCount, hasFilters, onReset }) => {
  const { t } = useTranslation();

  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 backdrop-blur-md">
      <div className="relative min-w-[220px] flex-1">
        <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          aria-label={t('dangerPage.searchLabel')}
          placeholder={t('dangerPage.searchPlaceholder')}
          className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/80 py-2 pr-10 pl-10 text-sm text-white placeholder-slate-400 outline-none focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label={t('dangerPage.clearSearch')}
            className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-slate-300">
          {t('dangerPage.filter')}
          <CyberSelect
            icon={<ShieldAlert size={14} />}
            active={Boolean(activeLevel)}
            value={activeLevel}
            onChange={(event) => onLevelChange(event.target.value)}
            wrapperClassName="min-w-[180px]"
          >
            <option value="">{t('dangerPage.all')}</option>
            {levels.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </CyberSelect>
        </label>

        <p aria-live="polite" className="font-mono text-xs font-semibold tracking-wider text-slate-300 uppercase">
          {t('dangerPage.count', { count: resultCount })}
        </p>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={onReset} icon={<RotateCcw size={13} aria-hidden="true" />}>
            {t('dangerPage.resetFilters')}
          </Button>
        )}
      </div>
    </div>
  );
};

const EmptyNarratives: React.FC<{ onReset: () => void }> = ({ onReset }) => {
  const { t } = useTranslation();
  return (
    <div className="mt-6 rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-10 text-center">
      <ShieldAlert size={36} aria-hidden="true" className="mx-auto mb-3 text-slate-400" />
      <h2 className="font-display text-lg font-bold tracking-wider text-slate-200 uppercase">
        {t('dangerPage.emptyTitle')}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
        {t('dangerPage.emptyHint')}
      </p>
      <Button variant="secondary" size="sm" className="mt-5" onClick={onReset} icon={<RotateCcw size={14} aria-hidden="true" />}>
        {t('dangerPage.resetFilters')}
      </Button>
    </div>
  );
};

type SelectedTier = '' | 'extreme' | 'high';

function tierFromLevel(value: string, pair: LevelPair): SelectedTier {
  if (value === pair.extreme) return 'extreme';
  if (value === pair.high) return 'high';
  return '';
}

function levelFromTier(tier: SelectedTier, pair: LevelPair): string {
  if (tier === 'extreme') return pair.extreme;
  if (tier === 'high') return pair.high;
  return '';
}

/**
 * Consequential narratives console (#379).
 * Uses only real catalog fields and integer counts, sorted alphabetically by title (no invented ranking or scores).
 */
const isConsequentialTheory = (
  { dangerLevel, entryType }: Pick<Theory, 'dangerLevel' | 'entryType'>,
  extremeLevel: string,
  highLevel: string,
): boolean => entryType !== 'documented_case' && (dangerLevel === extremeLevel || dangerLevel === highLevel);

export const DangerousNarratives: React.FC = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const theories = useAppSelector(selectAllTheories);
  const [tier, setTier] = useState<SelectedTier>('');
  const [categorySelection, setCategorySelection] = useState<{ language: Language; value: string } | null>(null);
  const [search, setSearch] = useState('');
  const levelPair = LEVELS[language];
  const { extreme: extremeLevel, high: highLevel } = levelPair;
  const levels = useMemo<readonly [string, string]>(() => [extremeLevel, highLevel], [extremeLevel, highLevel]);

  const catalogIds = useMemo(() => new Set(theories.map(({ id }) => id)), [theories]);

  const consequential = useMemo(() => {
    const { compare } = new Intl.Collator(language);
    return theories
      .filter((theory) => isConsequentialTheory(theory, extremeLevel, highLevel))
      .sort((a, b) => compare(a.title, b.title));
  }, [theories, extremeLevel, highLevel, language]);

  const activeLevel = levelFromTier(tier, levelPair);
  const categories = useMemo(() => buildCategoryBuckets(consequential, language), [consequential, language]);
  const activeCategory =
    categorySelection?.language === language && categories.some((bucket) => bucket.category === categorySelection.value)
      ? categorySelection.value
      : '';
  const normalizedQuery = search.trim().toLowerCase();

  const entries = useMemo(
    () => filterConsequential(consequential, { level: activeLevel, category: activeCategory, query: normalizedQuery }),
    [consequential, activeLevel, activeCategory, normalizedQuery],
  );

  const extremeCount = useMemo(
    () => consequential.filter((entry) => entry.dangerLevel === extremeLevel).length,
    [consequential, extremeLevel],
  );
  const hasFilters = Boolean(activeLevel || activeCategory || normalizedQuery);
  const selectLevel = (value: string) => setTier(tierFromLevel(value, levelPair));
  const selectCategory = (value: string) => setCategorySelection(value ? { language, value } : null);
  const resetFilters = () => {
    setTier('');
    setCategorySelection(null);
    setSearch('');
  };

  return (
    <PageFrame>
      <PageHeader title={t('dangerPage.title')} subtitle={t('dangerPage.subtitle')} icon={ShieldAlert} />

      <div className="mx-auto max-w-6xl">
        <p
          role="note"
          className="relative flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-950/20 p-4 text-sm leading-relaxed text-slate-200 backdrop-blur-sm"
        >
          <Info size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-amber-300" />
          <span>{t('dangerPage.limits')}</span>
        </p>

        <ThreatSummaryDeck
          totalCount={consequential.length}
          extremeCount={extremeCount}
          highCount={consequential.length - extremeCount}
          extremeLevel={extremeLevel}
          highLevel={highLevel}
          activeLevel={activeLevel}
          onSelectLevel={selectLevel}
          categories={categories}
          activeCategory={activeCategory}
          onSelectCategory={selectCategory}
        />

        <FilterToolbar
          search={search}
          onSearchChange={setSearch}
          activeLevel={activeLevel}
          levels={levels}
          onLevelChange={selectLevel}
          resultCount={entries.length}
          hasFilters={hasFilters}
          onReset={resetFilters}
        />

        {entries.length > 0 ? (
          <ul className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {entries.map((theory) => (
              <NarrativeDossierCard
                key={theory.id}
                theory={theory}
                isExtreme={theory.dangerLevel === extremeLevel}
                relatedCount={countLinkedTheories(theory, catalogIds)}
              />
            ))}
          </ul>
        ) : (
          <EmptyNarratives onReset={resetFilters} />
        )}
      </div>
    </PageFrame>
  );
};

export default DangerousNarratives;
