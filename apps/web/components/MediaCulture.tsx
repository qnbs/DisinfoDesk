
import React, {
  useMemo, useCallback, createContext, useContext, lazy
} from 'react';
import { ChartSuspense } from './charts/ChartSuspense';

const LazyMediaScatterChart = lazy(() =>
  import('./charts/LazyMediaCultureCharts').then((m) => ({ default: m.LazyMediaScatterChart }))
);
const LazyMediaBarChart = lazy(() =>
  import('./charts/LazyMediaCultureCharts').then((m) => ({ default: m.LazyMediaBarChart }))
);
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from 'react-i18next';
import { MEDIA_ITEMS } from '../constants';
import { MediaItem, MediaType } from '../types';
import { AUTHORS_FULL } from '../data/enriched';
import {
  Film, Book, Gamepad2, Tv, LayoutGrid, Search, ExternalLink, BarChart2, PieChart, Activity, Sliders, X, Clapperboard, FilterX, Star, Clock, ArrowDownCircle, Play, Upload
} from 'lucide-react';
import {
  Card, Button, Badge, PageFrame, PageHeader, EmptyState
} from './ui/Common';
import { useNavigate } from 'react-router-dom';
import { pickLocalized } from '../utils/localizedContent';
import { useMediaCollectionViewState, useMediaVisibleCountReset } from '@/hooks/useCollectionViewState';
import { useMediaCultureRouteCommands } from '@/hooks/useRouteCommands';

// --- 1. Pure Catalog Helpers & Logic Hook ---

interface MediaFilterCriteria {
    readonly filter: MediaType | 'ALL';
    readonly verdictFilter: string;
    readonly authorFilter: string;
    readonly theoryTagFilter: string;
    readonly search: string;
    readonly language: 'de' | 'en';
}

function collectMediaTheoryTags(items: readonly MediaItem[]): string[] {
    const tagSet = new Set<string>();
    items.forEach((item) => (item.relatedTheoryTags || []).forEach((tag) => tagSet.add(tag)));
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b)).slice(0, 80);
}

function collectMediaAuthors(items: readonly MediaItem[]): { authorId: string; name: string }[] {
    const set = new Set<string>();
    items.forEach((item) => (item.linkedAuthorIds || []).forEach((authorId) => set.add(authorId)));
    return Array.from(set)
        .map((authorId) => ({ authorId, name: AUTHORS_FULL.find((author) => author.id === authorId)?.name || authorId }))
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(0, 120);
}

function matchesListFilter(list: readonly string[] | undefined, selected: string): boolean {
    if (selected === 'ALL') return true;
    return list ? list.includes(selected) : false;
}

function matchesMediaSearch(item: MediaItem, search: string, language: 'de' | 'en'): boolean {
    if (!search) return true;
    if (item.title.toLowerCase().includes(search)) return true;
    return pickLocalized(language, item.descriptionDe, item.descriptionEn).toLowerCase().includes(search);
}

function matchesMediaCriteria(item: MediaItem, criteria: MediaFilterCriteria): boolean {
    if (criteria.filter !== 'ALL' && item.type !== criteria.filter) return false;
    if (criteria.verdictFilter !== 'ALL' && item.factCheckVerdict !== criteria.verdictFilter) return false;
    if (!matchesListFilter(item.linkedAuthorIds, criteria.authorFilter)) return false;
    if (!matchesListFilter(item.relatedTheoryTags, criteria.theoryTagFilter)) return false;
    return matchesMediaSearch(item, criteria.search, criteria.language);
}

function computeMediaStats(items: readonly MediaItem[]) {
    if (items.length === 0) return null;
    const total = items.length;
    const avgReality = Math.round(items.reduce((acc, i) => acc + i.realityScore, 0) / total);
    const complexityCounts: Record<string, number> = {};
    items.forEach((i) => { complexityCounts[i.complexity] = (complexityCounts[i.complexity] || 0) + 1; });
    const topComplexity = Object.entries(complexityCounts).sort((a, b) => b[1] - a[1])[0][0];
    return { total, avgReality, topComplexity };
}

function parseDroppedMediaItems(text: string): MediaItem[] {
    const parsed = JSON.parse(text) as MediaItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed
        .filter((item): item is MediaItem => Boolean(item?.id && item?.title && item?.type))
        .map((item, idx) => ({
            ...item,
            id: item.id || `import_${Date.now()}_${idx}`,
            tags: item.tags || ['Imported'],
            relatedTheoryTags: item.relatedTheoryTags || ['Imported'],
            factCheckVerdict: item.factCheckVerdict || 'UNVERIFIED',
        }));
}

function mergeUniqueMediaItems(prev: readonly MediaItem[], incoming: readonly MediaItem[]): MediaItem[] {
    const existing = new Set([...MEDIA_ITEMS.map((m) => m.id), ...prev.map((m) => m.id)]);
    const fresh: MediaItem[] = [];
    for (const item of incoming) {
        if (existing.has(item.id)) continue;
        existing.add(item.id);
        fresh.push(item);
    }
    return [...prev, ...fresh];
}

function buildMediaTypeFilters(t: ReturnType<typeof useTranslation>['t']): { id: MediaType | 'ALL'; label: string; icon: React.ReactNode }[] {
    return [
        { id: 'ALL', label: t('mediaPage.filter.all'), icon: <LayoutGrid size={14} /> },
        { id: 'MOVIE', label: t('mediaPage.filter.movie'), icon: <Film size={14} /> },
        { id: 'SERIES', label: t('mediaPage.filter.series'), icon: <Tv size={14} /> },
        { id: 'BOOK', label: t('mediaPage.filter.book'), icon: <Book size={14} /> },
        { id: 'GAME', label: t('mediaPage.filter.game'), icon: <Gamepad2 size={14} /> },
        { id: 'VIDEO', label: t('mediaPage.filter.video'), icon: <Play size={14} /> },
        { id: 'ARTICLE', label: t('mediaPage.filter.article'), icon: <ExternalLink size={14} /> },
        { id: 'IMAGE', label: t('mediaPage.filter.image'), icon: <LayoutGrid size={14} /> },
    ];
}

const useMediaCultureLogic = () => {
    const { language } = useLanguage();
    const { t } = useTranslation();
    const navigate = useNavigate();

    const {
        viewMode,
        setViewMode,
        filter,
        setFilter,
        verdictFilter,
        setVerdictFilter,
        authorFilter,
        setAuthorFilter,
        theoryTagFilter,
        setTheoryTagFilter,
        searchTerm,
        setSearchTerm,
        debouncedSearch,
        visibleCount,
        setVisibleCount,
        importedMedia,
        setImportedMedia,
        entryToken,
        restoredState,
        collection,
    } = useMediaCollectionViewState(MEDIA_ITEMS.length);

    const allMedia = useMemo(() => [...MEDIA_ITEMS, ...importedMedia], [importedMedia]);

    useMediaVisibleCountReset({
        filter,
        verdictFilter,
        authorFilter,
        theoryTagFilter,
        debouncedSearch,
        setVisibleCount,
        entryToken,
        restoredState,
    });

    const allTheoryTags = useMemo(() => collectMediaTheoryTags(allMedia), [allMedia]);
    const allAuthors = useMemo(() => collectMediaAuthors(allMedia), [allMedia]);

    const filteredMedia = useMemo(() => {
        const criteria: MediaFilterCriteria = {
            filter,
            verdictFilter,
            authorFilter,
            theoryTagFilter,
            search: debouncedSearch.toLowerCase(),
            language,
        };
        return allMedia.filter((item) => matchesMediaCriteria(item, criteria));
    }, [allMedia, filter, verdictFilter, authorFilter, theoryTagFilter, debouncedSearch, language]);

    const displayedMedia = useMemo(() => filteredMedia.slice(0, visibleCount), [filteredMedia, visibleCount]);

    const spotlightItem = useMemo(() => {
        if (filteredMedia.length === 0) return null;
        // Deterministic pseudo-random: hash the first item's id to pick a stable but varied index
        const seed = filteredMedia[0]?.id?.length ?? 0;
        const index = (seed * 7 + filteredMedia.length * 13) % filteredMedia.length;
        return filteredMedia[index];
    }, [filteredMedia]);

    const stats = useMemo(() => computeMediaStats(filteredMedia), [filteredMedia]);

    const handleClearFilters = useCallback(() => {
        setFilter('ALL');
        setVerdictFilter('ALL');
        setAuthorFilter('ALL');
        setTheoryTagFilter('ALL');
        setSearchTerm('');
    }, [setAuthorFilter, setFilter, setSearchTerm, setTheoryTagFilter, setVerdictFilter]);

    const handleDropImport = useCallback(async (file: File) => {
        try {
            const normalized = parseDroppedMediaItems(await file.text());
            if (normalized.length === 0) return;
            setImportedMedia((prev) => mergeUniqueMediaItems(prev, normalized));
        } catch {
            // silent fail in UI flow
        }
    }, [setImportedMedia]);

    const handleLoadMore = () => setVisibleCount(prev => prev + 12);
    const filters = useMemo(() => buildMediaTypeFilters(t), [t]);
    const onNavigateToArchive = (tag: string) => navigate(`/archive?filter=${encodeURIComponent(tag)}`);
    const onNavigateToDetail = (id: string) => {
        collection.capture();
        navigate(`/media/${id}`, { state: collection.returnState });
    };

    useMediaCultureRouteCommands({
        t, viewMode, activeFilterSelections: [filter, verdictFilter, authorFilter, theoryTagFilter],
        searchTerm, onSetViewMode: setViewMode, onClearFilters: handleClearFilters,
    });

    return {
        t,
        language,
        viewMode,
        setViewMode,
        filter,
        setFilter,
        searchTerm,
        setSearchTerm,
        verdictFilter,
        setVerdictFilter,
        authorFilter,
        setAuthorFilter,
        allAuthors,
        theoryTagFilter,
        setTheoryTagFilter,
        allTheoryTags,
        importedCount: importedMedia.length,
        handleDropImport,
        filteredMedia,
        displayedMedia,
        spotlightItem,
        stats,
        hasMore: visibleCount < filteredMedia.length,
        handleLoadMore,
        handleClearFilters,
        filters,
        onNavigateToArchive,
        onNavigateToDetail
    };
};

// --- 2. Context & Provider ---

type MediaCultureContextType = ReturnType<typeof useMediaCultureLogic>;
const MediaCultureContext = createContext<MediaCultureContextType | undefined>(undefined);

const useMediaCulture = () => {
  const context = useContext(MediaCultureContext);
  if (!context) throw new Error('useMediaCulture must be used within a MediaCultureProvider');
  return context;
};

const MediaCultureProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const logic = useMediaCultureLogic();
  return <MediaCultureContext.Provider value={logic}>{children}</MediaCultureContext.Provider>;
};

// --- 3. Sub-Components ---

const MediaTypeIcon: React.FC<{ type: MediaType }> = ({ type }) => {
    switch(type) {
        case 'MOVIE': return <Film size={16} />;
        case 'BOOK': return <Book size={16} />;
        case 'GAME': return <Gamepad2 size={16} />;
        case 'SERIES': return <Tv size={16} />;
        case 'COMIC': return <LayoutGrid size={16} />;
        default: return <LayoutGrid size={16} />;
    }
};

const getComplexityColor = (c: MediaItem['complexity']) => {
    switch(c) {
        case 'LOW': return 'green';
        case 'MEDIUM': return 'cyan';
        case 'HIGH': return 'orange';
        case 'MINDBENDING': return 'purple';
    }
};

const FilterChip: React.FC<{ label: string, active: boolean, onClick: () => void, icon?: React.ReactNode }> = ({ label, active, onClick, icon }) => (
    <button
        onClick={onClick}
        aria-pressed={active}
        className={`
            flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all border outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan
            ${active 
                ? 'bg-white text-slate-900 border-white shadow-[0_0_15px_rgba(255,255,255,0.3)] transform scale-105' 
                : 'bg-slate-900 text-slate-400 border-slate-700 hover:border-slate-500 hover:text-slate-200'}
        `}
    >
        {icon}
        {label}
    </button>
);

const SpotlightHero: React.FC = () => {
    const { spotlightItem, language, onNavigateToDetail, t } = useMediaCulture();
    if (!spotlightItem) return null;

    return (
        <article
            data-navigation-anchor={`spotlight:${spotlightItem.id}`}
            className="appearance-dark-island relative w-full h-[350px] md:h-[400px] rounded-2xl overflow-hidden mb-12 group border border-slate-800 shadow-2xl animate-fade-in"
        >
            <button
                type="button"
                data-navigation-focus-key={`media-spotlight:${spotlightItem.id}`}
                onClick={() => onNavigateToDetail(spotlightItem.id)}
                className="absolute inset-0 z-10 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-cyan"
            >
                <span className="sr-only">{t('a11y.viewDetails', { defaultValue: 'View details for' })} {spotlightItem.title}</span>
            </button>
            <div className="pointer-events-none absolute inset-0">
                <img src={spotlightItem.imageUrl} alt={`Artwork: ${spotlightItem.title}`} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105 opacity-60" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19] via-[#0B0F19]/60 to-transparent"></div>
                <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F19] via-transparent to-transparent"></div>
            </div>

            <div className="appearance-dark-island absolute top-4 right-4 bg-slate-950 backdrop-blur border border-white/10 px-3 py-1 rounded text-[10px] font-mono uppercase tracking-widest text-accent-cyan flex items-center gap-2">
                <Star size={12} className="fill-accent-cyan" /> {t('mediaPage.featuredSelection')}
            </div>

            <div className="pointer-events-none absolute bottom-0 left-0 p-6 md:p-10 w-full md:w-2/3 lg:w-1/2 z-20">
                <div className="flex items-center gap-3 mb-3 animate-fade-in-up">
                    <Badge label={spotlightItem.type} className="bg-accent-purple/20 text-accent-purple border-accent-purple/30" />
                    <span className="text-slate-300 font-mono text-xs">{spotlightItem.year}</span>
                </div>
                <h2 className="text-3xl md:text-5xl font-black text-white mb-4 leading-none tracking-tight drop-shadow-lg animate-fade-in-up" style={{ animationDelay: '100ms' }}>
                    {spotlightItem.title}
                </h2>
                <p className="text-sm text-slate-300 mb-6 line-clamp-3 leading-relaxed animate-fade-in-up" style={{ animationDelay: '200ms' }}>
                    {pickLocalized(language, spotlightItem.descriptionDe, spotlightItem.descriptionEn)}
                </p>
                <div className="flex gap-4 animate-fade-in-up" style={{ animationDelay: '300ms' }}>
                    <Button
                        className="pointer-events-auto"
                        data-navigation-focus-key={`media-spotlight-cta:${spotlightItem.id}`}
                        variant="primary"
                        icon={<Play size={16} fill="currentColor" />}
                        onClick={() => onNavigateToDetail(spotlightItem.id)}
                    >
                        {t('mediaPage.analyzeFile')}
                    </Button>
                </div>
            </div>
        </article>
    );
};

const MediaGridCard: React.FC<{ item: MediaItem, onTagClick: (tag: string) => void, onOpen: () => void }> = React.memo(({ item, onTagClick, onOpen }) => {
    const { language, t } = useMediaCulture();
    return (
        <article
            data-navigation-anchor={item.id}
            className="group relative h-[380px] rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-600 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl overflow-hidden flex flex-col"
        >
            <button
                type="button"
                data-navigation-focus-key={`media:${item.id}`}
                onClick={onOpen}
                className="absolute inset-0 z-10 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-cyan"
            >
                <span className="sr-only">{t('a11y.viewDetails', { defaultValue: 'View details for' })} {item.title}</span>
            </button>
            <div className="appearance-dark-island pointer-events-none relative z-20 h-48 shrink-0 overflow-hidden">
                 {item.imageUrl && (
                    <img src={item.imageUrl} alt={`Cover: ${item.title}`} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 opacity-70 group-hover:opacity-100" />
                 )}
                 <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent"></div>
                 <div className="appearance-dark-island absolute top-2 right-2 p-2 bg-slate-950 backdrop-blur rounded-lg border border-white/10 text-slate-300">
                    <MediaTypeIcon type={item.type} />
                 </div>
                 <div className="absolute bottom-2 left-4 right-4">
                    <h3 className="text-lg font-bold text-white leading-tight drop-shadow-md truncate">{item.title}</h3>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">{item.year} // {item.creator}</div>
                 </div>
            </div>
            
            <div className="pointer-events-none relative z-20 flex flex-1 flex-col bg-slate-900 p-4">
                <div className="flex justify-between items-center mb-3 text-[10px] font-mono text-slate-400 border-b border-slate-800 pb-2">
                    <span className="flex items-center gap-1"><Activity size={12} className="text-accent-cyan"/> {t('mediaPage.labels.realityScore').toUpperCase()}: {item.realityScore}%</span>
                    <span className={`px-1.5 py-0.5 rounded border ${getComplexityColor(item.complexity)}`}>{item.complexity}</span>
                </div>
                {item.factCheckVerdict && (
                    <div className="mb-2 text-[10px] font-mono text-yellow-300 uppercase">{t('mediaPage.verdictLabel')}: {item.factCheckVerdict}</div>
                )}
                <p className="text-xs text-slate-400 leading-relaxed line-clamp-3 mb-4 flex-1">
                    {pickLocalized(language, item.descriptionDe, item.descriptionEn)}
                </p>
                {(item.satiricalPreviewDe || item.satiricalPreviewEn) && (
                    <p className="text-[11px] text-accent-purple mb-3 line-clamp-2">
                        {pickLocalized(language, item.satiricalPreviewDe, item.satiricalPreviewEn)}
                    </p>
                )}
                <div className="flex flex-wrap gap-1.5 mt-auto">
                    {(item.relatedTheoryTags || []).slice(0, 2).map(tag => (
                        <button
                            key={tag}
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onTagClick(tag); }}
                            className="pointer-events-auto relative z-20 text-[9px] flex items-center gap-1 bg-slate-800 hover:bg-accent-cyan/10 text-slate-400 hover:text-accent-cyan border border-slate-700 hover:border-accent-cyan/30 px-2 py-1 rounded transition-colors uppercase font-bold tracking-wider"
                        >
                            <ExternalLink size={8} />
                            {tag}
                        </button>
                    ))}
                </div>
            </div>
        </article>
    );
});

const StatsCard: React.FC<{ label: string, value: string | number, icon: React.ReactNode, color: string }> = ({ label, value, icon, color }) => (
    <Card className="p-4 bg-slate-900/50 border-slate-800" contentClassName="flex items-center gap-3 sm:gap-4 min-w-0">
        <div className={`shrink-0 p-3 rounded-xl bg-slate-900 border border-slate-800 ${color}`}>
            {icon}
        </div>
        <div className="min-w-0">
            <div className="text-[10px] text-slate-400 uppercase tracking-widest font-bold truncate">{label}</div>
            <div className="text-xl sm:text-2xl font-black text-white font-display truncate">{value}</div>
        </div>
    </Card>
);

const MediaAnalytics: React.FC = () => {
    const { filteredMedia, stats, t } = useMediaCulture();
    
    // Prepare Data
    const scatterData = useMemo(() => filteredMedia.map(m => ({
        x: m.year,
        y: m.realityScore,
        z: m.complexity === 'MINDBENDING' ? 20 : 10,
        title: m.title,
        type: m.type
    })), [filteredMedia]);

    const typeDistribution = useMemo(() => {
        const dist: Record<string, number> = {};
        filteredMedia.forEach(m => dist[m.type] = (dist[m.type] || 0) + 1);
        return Object.entries(dist).map(([name, value]) => ({ name, value }));
    }, [filteredMedia]);

    return (
        <div className="animate-fade-in space-y-6">
            {stats && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <StatsCard label={t('mediaPage.stats.itemsIndexed')} value={stats.total} icon={<DatabaseIcon size={20} />} color="text-slate-300" />
                    <StatsCard label={t('mediaPage.stats.avgReality')} value={`${stats.avgReality}%`} icon={<Activity size={20} />} color="text-accent-cyan" />
                    <StatsCard label={t('mediaPage.stats.topComplexity')} value={stats.topComplexity} icon={<BrainIcon size={20} />} color="text-accent-purple" />
                    <StatsCard label={t('mediaPage.stats.avgYear')} value={Math.round(filteredMedia.reduce((acc, i) => acc + i.year, 0) / stats.total) || '-'} icon={<Clock size={20} />} color="text-yellow-500" />
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="min-h-[400px] p-5 flex flex-col" contentClassName="flex flex-1 flex-col">
                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                        <Activity size={16} className="text-accent-cyan" /> {t('mediaPage.charts.fictionReality')}
                    </h3>
                    <div className="flex-1 w-full" style={{ minHeight: '300px', width: '100%' }}>
                        <ChartSuspense minHeight={300}>
                            <LazyMediaScatterChart
                                data={scatterData}
                                axisYearLabel={t('mediaPage.charts.axisYear')}
                                axisRealityLabel={t('mediaPage.charts.axisRealityScore')}
                                seriesLabel={t('mediaPage.charts.seriesMedia')}
                            />
                        </ChartSuspense>
                    </div>
                </Card>

                <Card className="min-h-[400px] p-5 flex flex-col" contentClassName="flex flex-1 flex-col">
                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                        <PieChart size={16} className="text-accent-purple" /> {t('mediaPage.charts.distribution')}
                    </h3>
                    <div className="flex-1 w-full" style={{ minHeight: '300px', width: '100%' }}>
                        <ChartSuspense minHeight={300}>
                            <LazyMediaBarChart data={typeDistribution} />
                        </ChartSuspense>
                    </div>
                </Card>
            </div>
        </div>
    );
};

// Icons for stats (Helper)
const DatabaseIcon = ({ size }: { size: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s 9-1.34 9-3V5"></path></svg>;
const BrainIcon = ({ size }: { size: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"></path><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"></path></svg>;

const MediaHeader: React.FC = () => {
    const {
        t, filters, filter, setFilter, searchTerm, setSearchTerm, handleClearFilters, viewMode, setViewMode,
        verdictFilter, setVerdictFilter, authorFilter, setAuthorFilter, allAuthors, theoryTagFilter, setTheoryTagFilter, allTheoryTags, importedCount, handleDropImport
    } = useMediaCulture();

    const onDropFile: React.DragEventHandler<HTMLDivElement> = async (event) => {
        event.preventDefault();
        const file = event.dataTransfer.files?.[0];
        if (file) await handleDropImport(file);
    };

    return (
        <PageHeader 
            title={t('mediaPage.title')}
            subtitle={t('mediaPage.subtitle')}
            icon={Clapperboard}
            actions={
                <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
                    <button 
                        onClick={() => setViewMode('GRID')}
                        aria-pressed={viewMode === 'GRID'}
                        aria-label="Grid view"
                        className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded transition-colors ${viewMode === 'GRID' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        <LayoutGrid size={18} />
                    </button>
                    <button 
                        onClick={() => setViewMode('ANALYTICS')}
                        aria-pressed={viewMode === 'ANALYTICS'}
                        aria-label="Analytics view"
                        className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded transition-colors ${viewMode === 'ANALYTICS' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        <BarChart2 size={18} />
                    </button>
                </div>
            }
        >
            <div className="flex flex-col gap-4">
                {/* Search Bar */}
                <div className="relative w-full max-w-xl">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                        type="text" 
                        placeholder={t('mediaPage.searchPlaceholder')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-slate-900/50 border border-slate-700 text-white pl-12 pr-10 py-3 rounded-xl focus:outline-none focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan transition-all text-sm font-mono shadow-inner"
                    />
                    {searchTerm && (
                        <button 
                            onClick={() => setSearchTerm('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white min-w-[36px] min-h-[36px] flex items-center justify-center"
                            aria-label="Clear search"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-2">
                    <div className="mr-2 text-slate-400 text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                        <Sliders size={12} /> {t('common.filter')}:
                    </div>
                    {filters.map(f => (
                        <FilterChip 
                            key={f.id} 
                            label={f.label} 
                            icon={f.icon} 
                            active={filter === f.id} 
                            onClick={() => setFilter(f.id as MediaType | 'ALL')} 
                        />
                    ))}
                    {(filter !== 'ALL' || searchTerm) && (
                        <button 
                            onClick={handleClearFilters}
                            className="ml-auto text-xs text-red-400 hover:text-red-300 flex items-center gap-1 font-bold uppercase tracking-wide px-3 py-2 hover:bg-red-950/30 rounded transition-colors"
                        >
                            <FilterX size={12} /> {t('common.clear')}
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <select
                        value={verdictFilter} aria-label={t('mediaPage.allVerdicts')}
                        onChange={(e) => setVerdictFilter(e.target.value as NonNullable<MediaItem['factCheckVerdict']> | 'ALL')}
                        className="bg-slate-900 border border-slate-700 rounded px-3 py-2 text-xs text-slate-200"
                    >
                        <option value="ALL">{t('mediaPage.allVerdicts')}</option>
                        <option value="VERIFIED">VERIFIED</option>
                        <option value="MISLEADING">MISLEADING</option>
                        <option value="UNVERIFIED">UNVERIFIED</option>
                        <option value="SATIRE">SATIRE</option>
                        <option value="FICTION">FICTION</option>
                    </select>

                    <select
                        value={authorFilter} aria-label={t('mediaPage.allAuthors')}
                        onChange={(e) => setAuthorFilter(e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded px-3 py-2 text-xs text-slate-200"
                    >
                        <option value="ALL">{t('mediaPage.allAuthors')}</option>
                        {allAuthors.map((author) => <option key={author.authorId} value={author.authorId}>{author.name}</option>)}
                    </select>

                    <select
                        value={theoryTagFilter} aria-label={t('mediaPage.allTheoryLinks')}
                        onChange={(e) => setTheoryTagFilter(e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded px-3 py-2 text-xs text-slate-200"
                    >
                        <option value="ALL">{t('mediaPage.allTheoryLinks')}</option>
                        {allTheoryTags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
                    </select>

                    <div
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={onDropFile}
                        className="border border-dashed border-slate-600 rounded px-3 py-2 text-xs text-slate-400 flex items-center gap-2"
                    >
                        <Upload size={14} /> {t('mediaPage.dropMediaJson')} ({importedCount} {t('mediaPage.importedSuffix')})
                    </div>
                </div>
            </div>
        </PageHeader>
    );
};

// --- 4. Main Component ---

export const MediaCulture: React.FC = () => {
  return (
      <MediaCultureProvider>
        <PageFrame>
            <MediaHeader />
            <ContentSwitcher />
        </PageFrame>
      </MediaCultureProvider>
  );
};

const ContentSwitcher: React.FC = () => {
    const { viewMode, filteredMedia, displayedMedia, onNavigateToArchive, onNavigateToDetail, t, hasMore, handleLoadMore, filter, searchTerm } = useMediaCulture();

    if (filteredMedia.length === 0) {
        return (
            <div className="min-h-[400px] flex items-center justify-center">
                <EmptyState 
                    title={t('list.noResults')}
                    description={t('mediaPage.noMediaRecords')}
                    icon={Search} 
                />
            </div>
        );
    }

    if (viewMode === 'ANALYTICS') {
        return <MediaAnalytics />;
    }

    return (
        <div className="animate-fade-in pb-12">
            {/* Show Spotlight only if no search filters active */}
            {filter === 'ALL' && !searchTerm && <SpotlightHero />}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayedMedia.map(item => (
                    <MediaGridCard 
                        key={item.id} 
                        item={item} 
                        onTagClick={onNavigateToArchive} 
                        onOpen={() => onNavigateToDetail(item.id)} 
                    />
                ))}
            </div>

            {hasMore && (
                <div className="flex justify-center mt-12">
                    <Button 
                        variant="secondary" 
                        onClick={handleLoadMore} 
                        className="w-full md:w-auto min-w-[200px] py-4 border-slate-700 hover:border-accent-cyan"
                        icon={<ArrowDownCircle size={16} />}
                    >
                        {t('mediaPage.loadMoreEntries')}
                    </Button>
                </div>
            )}
        </div>
    );
};

export default MediaCulture;
