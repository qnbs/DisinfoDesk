import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText, Search, Trash2, Download, SortAsc, SortDesc, ShieldCheck,
  BarChart3, Clock, Check, X, FileCode,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Button, Card, Badge, PageHeader, PageFrame, EmptyState, AIDisclaimer,
} from './ui/Common';
import { CollectionFooter } from './ui/CollectionFooter';
import { useLanguage } from '../contexts/LanguageContext';
import i18n from '../i18n/init';
import { useAppSelector } from '../store/hooks';
import { dbService } from '../services/dbService';
import type { Language, StoredAnalysis, StoredMediaAnalysis } from '../types';
import { playSound, haptic } from '../utils/microInteractions';
import {
  buildTheoryReportMetadata,
  downloadFactCheckMarkdown,
  downloadFactCheckReport,
  downloadSafeJson,
  type FactCheckReport,
} from '../utils/factCheckReport';
import { mediaPath, theoryPath } from '../utils/analysisLinks';
import { analysisFindings } from '@/utils/analysisFindings';
import { isByRules, reportNotice } from '@/utils/evidenceStrength';
import { toReportReferences } from '@/utils/sourceAttribution';
import { useAnalysesCollectionViewState } from '@/hooks/useAnalysesCollectionViewState';
import type {
  AnalysesFilterType as FilterType,
  AnalysesSortField as SortField,
} from '@/hooks/useCollectionRestoration';

interface AnalysisItem {
  id: string;
  title: string;
  snippet: string;
  timestamp: number;
  type: 'theory' | 'media';
  language: Language;
  raw: StoredAnalysis | StoredMediaAnalysis;
}

function buildTheoryReport(item: AnalysisItem): FactCheckReport {
  const stored = item.raw as StoredAnalysis;
  const t = i18n.getFixedT(item.language);
  const byRules = isByRules(stored.execution);
  const metadata = buildTheoryReportMetadata(stored.data?.origin, stored.notes, stored.execution);
  return {
    generatedAt: new Date(item.timestamp).toISOString(),
    reportType: 'THEORY',
    id: stored.data?.id ?? item.id,
    title: item.title,
    language: item.language,
    summary: stored.data?.fullDescription,
    findings: analysisFindings(stored.data ?? {}, t, byRules),
    references: toReportReferences(stored.data?.sources),
    disclaimer: t(reportNotice(byRules)),
    ...(metadata ? { metadata } : {}),
  };
}

function exportAnalysisJson(item: AnalysisItem) {
  if (item.type === 'theory') {
    downloadFactCheckReport(buildTheoryReport(item));
  } else {
    downloadSafeJson(`analysis-${item.id}`, item.raw);
  }
}

function formatRelativeAge(timestamp: number, now: number): string {
  const diff = Math.max(0, now - timestamp);
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 60) return `${mins}m`;
  if (hours < 24) return `${hours}h`;
  return `${days}d`;
}

function formatShortDate(timestamp: number, language: Language): string {
  try {
    return new Intl.DateTimeFormat(language === 'de' ? 'de-DE' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

const useAnalysesLogic = () => {
  const { language } = useLanguage();
  const navigate = useNavigate();
  const settings = useAppSelector(state => state.settings.config);

  const [items, setItems] = useState<AnalysisItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const {
    searchQuery,
    setSearchQuery,
    filterType,
    setFilterType,
    sortField,
    setSortField,
    sortDir,
    setSortDir,
    visibleCount,
    setVisibleCount,
    collection,
  } = useAnalysesCollectionViewState(!loading);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const [analyses, mediaAnalyses] = await Promise.all([
        dbService.getAll<StoredAnalysis>('analyses'),
        dbService.getAll<StoredMediaAnalysis>('media_analyses'),
      ]);

      const mapped: AnalysisItem[] = [
        ...analyses.map(a => ({
          id: a.id,
          title: a.title,
          snippet: a.data?.fullDescription ?? a.data?.originStory ?? '',
          timestamp: a.timestamp,
          type: 'theory' as const,
          language: a.language,
          raw: a,
        })),
        ...mediaAnalyses.map(m => ({
          id: m.id,
          title: m.title,
          snippet: m.data?.plotSummary ?? m.data?.realWorldParallels ?? '',
          timestamp: m.timestamp,
          type: 'media' as const,
          language: m.language,
          raw: m,
        })),
      ];

      setItems(mapped);
    } catch (e) {
      console.error('Failed to load analyses', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadItems();
    }, 0);
    return () => {
      window.clearTimeout(timer);
    };
  }, [loadItems]);

  const counts = useMemo(() => {
    let theories = 0;
    let media = 0;
    for (const item of items) {
      if (item.type === 'theory') theories += 1;
      else media += 1;
    }
    return { total: items.length, theories, media };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = items.filter(item => {
      if (filterType !== 'all' && item.type !== filterType) return false;
      if (!q) return true;
      return item.title.toLowerCase().includes(q) || item.snippet.toLowerCase().includes(q);
    });

    return [...filtered].sort((a, b) => {
      const valA = sortField === 'timestamp' ? a.timestamp : a.title.toLowerCase();
      const valB = sortField === 'timestamp' ? b.timestamp : b.title.toLowerCase();
      if (valA < valB) return sortDir === 'asc' ? -1 : 1;
      if (valA > valB) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [items, filterType, searchQuery, sortField, sortDir]);

  const handleConfirmDelete = useCallback(
    async (item: AnalysisItem) => {
      const store = item.type === 'theory' ? 'analyses' : 'media_analyses';
      await dbService.delete(store, item.id);
      setItems(prev => prev.filter(i => i.id !== item.id));
      setPendingDeleteId(null);
      playSound('click', settings.soundEnabled);
    },
    [settings.soundEnabled],
  );

  const handleExportJson = useCallback(
    (item: AnalysisItem) => {
      exportAnalysisJson(item);
      playSound('success', settings.soundEnabled);
    },
    [settings.soundEnabled],
  );

  const handleExportMarkdown = useCallback(
    (item: AnalysisItem) => {
      if (item.type !== 'theory') return;
      downloadFactCheckMarkdown(buildTheoryReport(item));
      playSound('success', settings.soundEnabled);
    },
    [settings.soundEnabled],
  );

  const visibleItems = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount],
  );
  const hasMore = visibleCount < filteredItems.length;
  const handleLoadMore = useCallback(() => {
    setVisibleCount((prev) => prev + 12);
  }, [setVisibleCount]);

  const handleOpen = useCallback(
    (item: AnalysisItem) => {
      collection.capture();
      navigate(
        item.type === 'theory' ? theoryPath(item.raw as StoredAnalysis) : mediaPath(item),
        { state: collection.returnState },
      );
      playSound('navigate', settings.soundEnabled);
      haptic('light');
    },
    [collection, navigate, settings.soundEnabled],
  );

  const toggleSort = useCallback(() => {
    setSortDir(prev => (prev === 'desc' ? 'asc' : 'desc'));
  }, [setSortDir]);

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setFilterType('all');
  }, [setFilterType, setSearchQuery]);

  return {
    items,
    filteredItems,
    visibleItems,
    hasMore,
    handleLoadMore,
    counts,
    loading,
    now,
    searchQuery,
    setSearchQuery,
    sortField,
    setSortField,
    sortDir,
    toggleSort,
    filterType,
    setFilterType,
    pendingDeleteId,
    setPendingDeleteId,
    handleConfirmDelete,
    handleExportJson,
    handleExportMarkdown,
    handleOpen,
    resetFilters,
    navigate,
    language,
  };
};

type AnalysesLogic = ReturnType<typeof useAnalysesLogic>;

const Toolbar: React.FC<{ logic: AnalysesLogic }> = ({ logic }) => {
  const { searchQuery, setSearchQuery, filterType, setFilterType, sortDir, toggleSort, sortField, setSortField } = logic;
  const { t } = useTranslation();

  return (
    <div className="flex flex-col md:flex-row gap-3 mb-6">
      <div className="relative flex-1">
        <Search size={14} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          data-navigation-focus-key="analyses:search"
          onChange={e => setSearchQuery(e.target.value)}
          aria-label={t('analyses.searchLabel')}
          placeholder={t('analyses.searchPlaceholder')}
          className="w-full min-h-11 bg-slate-900/70 border border-slate-700 rounded-lg py-2 pl-9 pr-12 text-xs text-white placeholder-slate-400 outline-none focus:border-accent-cyan transition-all font-mono"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label={t('analyses.actions.clearSearch')}
            className="absolute right-0.5 top-1/2 -translate-y-1/2 flex min-h-11 min-w-11 items-center justify-center text-slate-400 hover:text-white rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <div
          role="group"
          aria-label={t('analyses.filter.groupLabel')}
          className="flex bg-slate-900/70 border border-slate-700 rounded-lg overflow-hidden"
        >
          {(['all', 'theory', 'media'] as FilterType[]).map(ft => (
            <button
              key={ft}
              type="button"
              aria-pressed={filterType === ft}
              onClick={() => setFilterType(ft)}
              className={`min-h-11 px-3 py-2 text-[10px] font-mono uppercase tracking-widest transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
                filterType === ft ? 'bg-accent-cyan/10 text-accent-cyan font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t(`analyses.filter.${ft}`)}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={toggleSort}
          aria-label={sortDir === 'desc' ? t('analyses.sort.newestFirst') : t('analyses.sort.oldestFirst')}
          title={sortDir === 'desc' ? t('analyses.sort.newestFirst') : t('analyses.sort.oldestFirst')}
          className="flex min-h-11 min-w-11 items-center justify-center gap-1 px-3 py-2 bg-slate-900/70 border border-slate-700 rounded-lg text-[10px] font-mono text-slate-300 hover:text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
        >
          {sortDir === 'desc' ? <SortDesc size={14} aria-hidden="true" /> : <SortAsc size={14} aria-hidden="true" />}
        </button>

        <select
          value={sortField}
          onChange={e => setSortField(e.target.value as SortField)}
          aria-label={t('analyses.sort.fieldLabel')}
          className="min-h-11 bg-slate-900/70 border border-slate-700 rounded-lg px-2.5 py-2 text-[10px] font-mono text-slate-300 outline-none focus:border-accent-cyan"
        >
          <option value="timestamp">{t('analyses.sort.date')}</option>
          <option value="title">{t('analyses.sort.title')}</option>
        </select>
      </div>
    </div>
  );
};

const AnalysisCard: React.FC<{ item: AnalysisItem; logic: AnalysesLogic }> = ({ item, logic }) => {
  const {
    handleOpen, handleExportJson, handleExportMarkdown,
    pendingDeleteId, setPendingDeleteId, handleConfirmDelete, now, language,
  } = logic;
  const { t } = useTranslation();

  const isConfirming = pendingDeleteId === item.id;
  const timeAgo = formatRelativeAge(item.timestamp, now);
  const formattedDate = formatShortDate(item.timestamp, language);

  return (
    <div data-navigation-anchor={item.id}>
    <Card variant="glass" className="p-4 group hover:border-slate-600 transition-all">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <button
          type="button"
          data-navigation-focus-key={`analysis:${item.id}`}
          onClick={() => handleOpen(item)}
          className="flex-1 text-left min-w-0 group/link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan rounded-lg"
        >
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge
              label={t(`analyses.badge.${item.type}`)}
              className={`text-[8px] py-0 px-1.5 ${
                item.type === 'theory'
                  ? 'border-accent-cyan/30 text-accent-cyan'
                  : 'border-accent-purple/30 text-accent-purple'
              }`}
            />
            <span className="text-[10px] font-mono text-slate-400 uppercase">{item.language}</span>
            <span className="text-[10px] font-mono text-slate-400 ml-auto flex items-center gap-1">
              <Clock size={10} aria-hidden="true" />
              <span>{formattedDate ? `${formattedDate} · ${timeAgo}` : timeAgo}</span>
            </span>
          </div>
          <div className="text-sm font-bold text-white break-words leading-snug group-hover/link:text-accent-cyan transition-colors">
            {item.title}
          </div>
          {item.snippet && (
            <p className="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">{item.snippet}</p>
          )}
        </button>

        <div className="flex items-center gap-1 flex-shrink-0">
          {isConfirming ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void handleConfirmDelete(item)}
                aria-label={`${t('analyses.actions.confirmDelete')}: ${item.title}`}
                className="inline-flex min-h-11 items-center gap-1 px-3 py-2 rounded-lg bg-red-500/20 border border-red-500/40 text-red-400 hover:bg-red-500/30 text-[11px] font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              >
                <Check size={14} aria-hidden="true" />
                <span>{t('analyses.actions.delete')}</span>
              </button>
              <button
                type="button"
                onClick={() => setPendingDeleteId(null)}
                aria-label={t('analyses.actions.cancelDelete')}
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleExportJson(item)}
                aria-label={`${t('analyses.actions.export')}: ${item.title}`}
                title={t('analyses.actions.export')}
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-accent-cyan hover:bg-slate-800 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
              >
                <Download size={15} aria-hidden="true" />
              </button>
              {item.type === 'theory' && (
                <button
                  type="button"
                  onClick={() => handleExportMarkdown(item)}
                  aria-label={`${t('analyses.actions.exportMarkdown')}: ${item.title}`}
                  title={t('analyses.actions.exportMarkdown')}
                  className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-accent-cyan hover:bg-slate-800 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
                >
                  <FileCode size={15} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setPendingDeleteId(item.id)}
                aria-label={`${t('analyses.actions.delete')}: ${item.title}`}
                title={t('analyses.actions.delete')}
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-red-400 hover:bg-slate-800 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>
    </Card>
    </div>
  );
};

const AnalysesList: React.FC<{ logic: AnalysesLogic }> = ({ logic }) => {
  const { items, filteredItems, visibleItems, hasMore, handleLoadMore, loading, resetFilters, navigate } = logic;
  const { t } = useTranslation();

  if (loading) {
    return (
      <div className="space-y-3" role="status" aria-live="polite">
        {[1, 2, 3].map(i => (
          <Card key={i} className="p-4">
            <div className="space-y-3">
              <div className="h-3 w-1/4 rounded shimmer-loading motion-reduce:animate-none" />
              <div className="h-4 w-3/4 rounded shimmer-loading motion-reduce:animate-none" style={{ animationDelay: '100ms' }} />
              <div className="h-2 w-1/2 rounded shimmer-loading motion-reduce:animate-none" style={{ animationDelay: '200ms' }} />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title={t('analyses.empty.title')}
        description={t('analyses.empty.description')}
        action={
          <Button variant="primary" onClick={() => navigate('/factcheck')} icon={<ShieldCheck size={16} />}>
            {t('analyses.empty.action')}
          </Button>
        }
      />
    );
  }

  if (filteredItems.length === 0) {
    return (
      <EmptyState
        icon={Search}
        title={t('analyses.empty.noMatchesTitle')}
        description={t('analyses.empty.noMatchesDescription')}
        action={
          <Button variant="ghost" onClick={resetFilters}>
            {t('analyses.empty.resetFilters')}
          </Button>
        }
      />
    );
  }

  return (
    <>
      <div className="space-y-3">
        {visibleItems.map(item => (
          <AnalysisCard key={item.id} item={item} logic={logic} />
        ))}
      </div>
      <CollectionFooter
        loadedCount={visibleItems.length}
        totalCount={filteredItems.length}
        hasMore={hasMore}
        loadMoreLabel={t('analyses.actions.loadMore')}
        onLoadMore={handleLoadMore}
      />
    </>
  );
};

const StatsBar: React.FC<{ logic: AnalysesLogic }> = ({ logic }) => {
  const { counts, filteredItems, visibleItems } = logic;
  const { t } = useTranslation();
  if (counts.total === 0) return null;

  const isFiltered = filteredItems.length !== counts.total;
  const isBatched = visibleItems.length < filteredItems.length;

  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-slate-300">
      <span>
        {t('analyses.stats.total')}: <strong className="text-white">{counts.total}</strong>
      </span>
      <span className="text-slate-400">
        {t('analyses.stats.theories')}: <strong className="text-accent-cyan">{counts.theories}</strong>
      </span>
      <span className="text-slate-400">
        {t('analyses.stats.media')}: <strong className="text-accent-purple">{counts.media}</strong>
      </span>
      {(isFiltered || isBatched) && (
        <span className="text-accent-cyan" data-testid="analyses-showing-stat">
          ({t('analyses.stats.showing', { shown: visibleItems.length, total: filteredItems.length })})
        </span>
      )}
    </div>
  );
};

export const MyAnalyses: React.FC = () => {
  const logic = useAnalysesLogic();
  const { t } = useTranslation();

  return (
    <PageFrame>
      <PageHeader
        icon={BarChart3}
        title={t('analyses.headerTitle')}
        subtitle={t('analyses.headerSubtitle')}
        actions={
          <Button variant="primary" size="sm" onClick={() => logic.navigate('/factcheck')} icon={<ShieldCheck size={14} />}>
            {t('analyses.actions.newCheck')}
          </Button>
        }
      />

      <StatsBar logic={logic} />
      <Toolbar logic={logic} />
      <AnalysesList logic={logic} />
      <div className="mt-6">
        <AIDisclaimer />
      </div>
    </PageFrame>
  );
};
