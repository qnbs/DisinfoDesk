
import React, {
  useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef, createContext, useContext
} from 'react';
import { dbService, StorageStats } from '../services/dbService';
import {
  Card, Button, PageFrame, PageHeader, EmptyState, SECTION_HAIRLINE_CLASSES
} from './ui/Common';
import { CollectionFooter } from './ui/CollectionFooter';
import {
  Database, Trash2, Edit3, Save, Search, Server, FileText, MessageSquare, Skull, Lock, Download, ShieldCheck, Terminal, HardDrive, Film, Eye, X, Scan, RotateCcw, CheckSquare
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../contexts/ToastContext';
import {
  type VaultTab as Tab,
  type VaultRecord as DatabaseRecord,
  VAULT_STORE_MAP as STORE_NAME_MAP,
  formatVaultBytes as formatBytes,
  getNextVaultTab,
  parseVaultRecordUpdate,
} from '../utils/vaultRecords';
import { RecordPreview, VaultRecordCard } from './vault/VaultRecordViews';
import { VaultInspectorDialog } from './vault/VaultInspectorDialog';
import { useVaultInspectorViewport, useVaultSplitScrollViewport } from './vault/useVaultInspectorViewport';
import { useVaultRouteCommands } from '../hooks/useWorkspaceRouteCommands';

type SaveNotice = { recordId: string; message: string };

const VAULT_BATCH_SIZE = 12;

function useVaultBatch(filteredData: DatabaseRecord[]) {
    const [visibleCount, setVisibleCount] = useState(VAULT_BATCH_SIZE);
    const visibleData = useMemo(
        () => filteredData.slice(0, visibleCount),
        [filteredData, visibleCount],
    );
    const hasMore = visibleCount < filteredData.length;
    const loadMore = useCallback(() => {
        setVisibleCount((prev) => prev + VAULT_BATCH_SIZE);
    }, []);
    const resetBatch = useCallback(() => {
        setVisibleCount(VAULT_BATCH_SIZE);
    }, []);
    return { visibleData, hasMore, loadMore, resetBatch };
}

// --- 1. LOGIC HOOK ---

const useVaultLogic = () => {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const isOverlayViewport = useVaultInspectorViewport();
    
    const [activeTab, setActiveTab] = useState<Tab>('ANALYSES');
    const [data, setData] = useState<DatabaseRecord[]>([]);
    const [stats, setStats] = useState<StorageStats>({ usageBytes: 0, recordCounts: { analyses: 0, media_analyses: 0, chats: 0, satires: 0, app_state: 0, blob_storage: 0 }, totalRecords: 0, encrypted: false, compressionRatio: 0 });
    const [loading, setLoading] = useState(false);
    
    // Selection & Viewing
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [searchTerm, setSearchTerm] = useState('');
    const [inspectorMode, setInspectorMode] = useState<'VISUAL' | 'CODE'>('VISUAL');

    // Editing State
    const [editMode, setEditMode] = useState(false);
    const [editedContent, setEditedContent] = useState('');
    const [saveNotice, setSaveNotice] = useState<SaveNotice | null>(null);
    const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
    const restoreFocusAfterCloseRef = useRef(false);

    // Load Data
    const refreshData = useCallback(async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            const newStats = await dbService.getStorageStats();
            setStats(newStats);
            const result = await dbService.getAll<DatabaseRecord>(STORE_NAME_MAP[activeTab]);
            setData(result.sort((a, b) => b.timestamp - a.timestamp));
            // A selection that no longer exists is dropped. Not read here, or every selection would reload.
            setSelectedId((selected) => (result.some(({ id }) => id === selected) ? selected : null));
        } catch (e) {
            console.error('Vault Access Denied', e);
            showToast(t('vault.openFailed'), 'error');
        } finally {
            setLoading(false);
        }
    }, [activeTab, showToast, t]);

    useEffect(() => {
        queueMicrotask(() => {
            void refreshData();
        });
    }, [refreshData]);

    const selectedRecord = useMemo(() => data.find(d => d.id === selectedId), [data, selectedId]);
    const serializedSelected = useMemo(
        () => (selectedRecord ? JSON.stringify(selectedRecord, null, 2) : ''),
        [selectedRecord],
    );
    const isDirty = editMode && Boolean(selectedRecord) && editedContent !== serializedSelected;

    const confirmDiscardIfDirty = useCallback(
        () => !isDirty || window.confirm(t('vault.confirmDiscard')),
        [isDirty, t],
    );

    const handleStartEdit = useCallback(() => {
        if (!selectedRecord) return;
        setEditMode(true);
        setInspectorMode('CODE');
        setEditedContent(serializedSelected);
        setSaveNotice(null);
    }, [selectedRecord, serializedSelected]);

    const handleCancelEdit = useCallback(() => {
        if (!confirmDiscardIfDirty()) return;
        setEditMode(false);
        setEditedContent('');
        setSaveNotice(null);
    }, [confirmDiscardIfDirty]);

    const closeInspector = useCallback(() => {
        if (!confirmDiscardIfDirty()) return;
        restoreFocusAfterCloseRef.current = isOverlayViewport && Boolean(lastTriggerRef.current?.isConnected);
        setSelectedId(null);
        setEditMode(false);
        setEditedContent('');
        setSaveNotice(null);
    }, [confirmDiscardIfDirty, isOverlayViewport]);

    const handleSelect = (id: string, multi: boolean, trigger?: HTMLButtonElement | null) => {
        if (multi) {
            const newSet = new Set(selectedIds);
            if (newSet.has(id)) newSet.delete(id);
            else newSet.add(id);
            setSelectedIds(newSet);
            return;
        }
        if (selectedId === id) return;
        if (!confirmDiscardIfDirty()) return;
        if (trigger) lastTriggerRef.current = trigger;
        setSelectedId(id);
        setEditMode(false);
        setEditedContent('');
        setSaveNotice(null);
        setInspectorMode('VISUAL');
        if (selectedIds.size <= 1) setSelectedIds(new Set([id]));
    };

    const handleBatchDelete = async () => {
        const ids = Array.from(selectedIds);
        if (ids.length === 0) return;
        if (!window.confirm(t('vault.confirmDelete', { count: ids.length }))) return;

        try {
            await dbService.deleteBatch(STORE_NAME_MAP[activeTab], ids);
            setSelectedIds(new Set());
            setSelectedId(null);
            setEditMode(false);
            showToast(t('vault.deletedToast', { count: ids.length }), 'success');
            void refreshData();
        } catch {
            showToast(t('vault.deleteFailed'), 'error');
        }
    };

    const handleSaveEdit = async () => {
        if (!selectedId) return;
        const updatedItem = parseVaultRecordUpdate(editedContent, selectedId);
        if (!updatedItem) {
            setSaveNotice({ recordId: selectedId, message: t('vault.invalidJsonToast') });
            return;
        }
        try {
            await dbService.put(STORE_NAME_MAP[activeTab], updatedItem);
            setEditMode(false);
            setEditedContent('');
            setSaveNotice({ recordId: selectedId, message: t('vault.savedToast') });
            // Keep the record trigger mounted for focus restoration while updating the saved view.
            void refreshData(false);
        } catch {
            setSaveNotice({ recordId: selectedId, message: t('vault.saveFailed') });
        }
    };

    const handleExport = async () => {
        try {
            const blob = await dbService.exportFullDatabase();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `vault_dump_${Date.now()}.json`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            showToast(t('vault.exportedToast'), 'success');
        } catch {
            showToast(t('search.status.exportError'), 'error');
        }
    };

    const normalizedSearchTerm = searchTerm.trim();

    const filteredData = useMemo(() => {
        const term = normalizedSearchTerm.toLowerCase();
        if (!term) return data;
        return data.filter(item =>
            item.title?.toLowerCase().includes(term) ||
            item.id.toLowerCase().includes(term)
        );
    }, [data, normalizedSearchTerm]);

    const { visibleData, hasMore, loadMore, resetBatch } = useVaultBatch(filteredData);

    const handleSearchChange = useCallback((term: string) => {
        setSearchTerm(term);
        resetBatch();
    }, [resetBatch]);

    const handleTabChange = (tab: Tab): boolean => {
        if (tab === activeTab || !confirmDiscardIfDirty()) return false;
        setActiveTab(tab);
        setSelectedId(null);
        setSelectedIds(new Set());
        setSearchTerm('');
        resetBatch();
        setEditMode(false);
        setEditedContent('');
        setSaveNotice(null);
        return true;
    };

    const selectedCount = selectedIds.size;
    const allVisibleSelected = visibleData.length > 0 && visibleData.every((item) => selectedIds.has(item.id));
    const toggleSelectVisible = useCallback(() => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            for (const item of visibleData) {
                if (allVisibleSelected) next.delete(item.id);
                else next.add(item.id);
            }
            return next;
        });
    }, [allVisibleSelected, visibleData]);

    useLayoutEffect(() => {
        if (selectedRecord || !restoreFocusAfterCloseRef.current) return;
        restoreFocusAfterCloseRef.current = false;
        if (lastTriggerRef.current?.isConnected) lastTriggerRef.current.focus();
    }, [selectedRecord]);

    return {
        t, activeTab, handleTabChange, closeInspector, refreshData,
        stats, loading, data: filteredData, visibleData, hasMore, loadMore,
        selectedId, selectedRecord, selectedIds, selectedCount,
        allVisibleSelected, toggleSelectVisible,
        handleSelect, handleBatchDelete, handleSaveEdit, handleExport, saveNotice,
        searchTerm, normalizedSearchTerm, setSearchTerm: handleSearchChange,
        inspectorMode, setInspectorMode,
        editMode, isDirty, handleStartEdit, handleCancelEdit,
        editedContent, setEditedContent,
        isOverlayViewport,
        formatBytes
    };
};

// --- 2. CONTEXT ---

const VaultContext = createContext<ReturnType<typeof useVaultLogic> | undefined>(undefined);
const useVault = () => {
    const ctx = useContext(VaultContext);
    if (!ctx) throw new Error("useVault outside provider");
    return ctx;
};

// --- 3. COMPONENTS ---

interface VaultBankDescriptor {
    id: Tab;
    label: string;
    icon: React.ElementType;
    color: string;
}

const DataBankTabButton: React.FC<{
    bank: VaultBankDescriptor;
    count: number;
    percent: number;
    isActive: boolean;
    buttonRef: (el: HTMLButtonElement | null) => void;
    onSelect: () => void;
    onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>) => void;
}> = ({ bank, count, percent, isActive, buttonRef, onSelect, onKeyDown }) => {
    const bankKey = bank.id.toLowerCase();
    return (
        <button
            ref={buttonRef}
            id={`vault-tab-${bankKey}`}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={isActive ? `vault-panel-${bankKey}` : undefined}
            tabIndex={isActive ? 0 : -1}
            onClick={onSelect}
            onKeyDown={onKeyDown}
            className={`
                relative flex flex-col p-3 md:p-4 rounded-xl border transition-all duration-300 group overflow-hidden text-left min-w-[100px] md:min-w-0 shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan
                ${isActive
                    ? 'bg-slate-900 border-slate-600 shadow-lg'
                    : 'bg-slate-950/30 border-slate-800 hover:bg-slate-900 hover:border-slate-700'}
            `}
        >
            <div
                aria-hidden="true"
                className={`absolute bottom-0 left-0 h-1 transition-all duration-500 motion-reduce:transition-none ${bank.color}`}
                style={{ width: isActive ? '100%' : `${percent}%`, opacity: isActive ? 1 : 0.3 }}
            />
            <div className="flex flex-col md:flex-row items-center md:justify-between mb-1 md:mb-2 relative z-10 gap-1">
                <span className={`p-1.5 md:p-2 rounded-lg ${isActive ? 'bg-white/10 text-white' : 'bg-slate-900 text-slate-400'}`}>
                    <bank.icon size={16} aria-hidden="true" />
                </span>
                <span className="font-mono text-[10px] md:text-xs font-bold tabular-nums text-slate-400">{count}</span>
            </div>
            <span className={`block text-[10px] md:text-xs font-bold uppercase tracking-wider relative z-10 text-center md:text-left ${isActive ? 'text-white' : 'text-slate-400'}`}>
                {bank.label}
            </span>
            {isActive && <div aria-hidden="true" className="absolute inset-0 bg-white/5 animate-pulse motion-reduce:animate-none pointer-events-none" />}
        </button>
    );
};

// Left Panel: Data Banks
const DataBankSelector: React.FC = () => {
    const { activeTab, handleTabChange, stats, t } = useVault();
    const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

    const banks: VaultBankDescriptor[] = [
        { id: 'ANALYSES', label: t('vault.tabs.analyses'), icon: FileText, color: 'bg-accent-cyan' },
        { id: 'MEDIA', label: t('vault.tabs.media'), icon: Film, color: 'bg-accent-purple' },
        { id: 'CHATS', label: t('vault.tabs.chats'), icon: MessageSquare, color: 'bg-green-500' },
        { id: 'SATIRES', label: t('vault.tabs.satires'), icon: Skull, color: 'bg-yellow-500' },
    ];

    const maxCount = Math.max(...(Object.values(stats.recordCounts) as number[]), 1);

    const handleTabClick = (tab: Tab) => {
        if (!handleTabChange(tab)) {
            tabRefs.current[activeTab]?.focus();
        }
    };

    const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, current: Tab) => {
        const next = getNextVaultTab(current, e.key);
        if (!next) return;
        e.preventDefault();
        if (handleTabChange(next)) {
            tabRefs.current[next]?.focus();
        }
    };

    return (
        <div
            role="tablist"
            aria-label={t('vault.directory')}
            className="flex md:flex-col gap-2 p-2 md:p-4 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-950/50 backdrop-blur-xl w-full md:w-52 xl:w-60 2xl:w-64 shrink-0 overflow-x-auto md:overflow-visible"
        >
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 items-center gap-2 hidden md:flex">
                <Server size={12} aria-hidden="true" /> {t('vault.directory')}
            </div>
            {banks.map(bank => {
                const count = stats.recordCounts[STORE_NAME_MAP[bank.id]] || 0;
                return (
                    <DataBankTabButton
                        key={bank.id}
                        bank={bank}
                        count={count}
                        percent={(count / maxCount) * 100}
                        isActive={activeTab === bank.id}
                        buttonRef={(el) => { tabRefs.current[bank.id] = el; }}
                        onSelect={() => handleTabClick(bank.id)}
                        onKeyDown={(e) => handleTabKeyDown(e, bank.id)}
                    />
                );
            })}

            <div className="mt-auto pt-6 border-t border-slate-800 hidden md:block">
                <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800 flex items-center gap-3">
                    <ShieldCheck size={16} aria-hidden="true" className="text-slate-400 shrink-0" />
                    <p className="text-xs text-slate-300">{t('vault.storedLocally')}</p>
                </div>
            </div>
        </div>
    );
};

const VaultToolbar: React.FC = () => {
    const {
        data, visibleData, searchTerm, setSearchTerm,
        allVisibleSelected, toggleSelectVisible, t,
    } = useVault();
    const searchInputRef = useRef<HTMLInputElement>(null);
    const indexDisplay = visibleData.length < data.length
        ? `${visibleData.length} / ${data.length}`
        : String(data.length);

    const handleClearSearch = () => {
        searchInputRef.current?.focus();
        setSearchTerm('');
    };

    return (
        <div className="p-4 border-b border-slate-800 flex flex-wrap gap-3 items-center bg-slate-900/80 backdrop-blur-sm z-10">
            <div className="relative flex-1 min-w-[180px] group">
                <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-accent-cyan transition-colors" size={14} />
                <input
                    ref={searchInputRef}
                    type="text"
                    aria-label={t('vault.searchPlaceholder')}
                    placeholder={t('vault.searchPlaceholder')}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full min-h-11 bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-12 py-2 text-xs text-white font-mono focus:border-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan outline-none transition-all placeholder-slate-400"
                />
                {searchTerm && (
                    <button
                        type="button"
                        onClick={handleClearSearch}
                        aria-label={t('vault.clearSearch')}
                        className="absolute right-0.5 top-1/2 -translate-y-1/2 flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
                    >
                        <X size={14} aria-hidden="true" />
                    </button>
                )}
            </div>
            <div className="flex items-center gap-3 shrink-0">
                {visibleData.length > 0 && (
                    <button
                        type="button"
                        onClick={toggleSelectVisible}
                        aria-pressed={allVisibleSelected}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/70 px-3 font-mono text-[10px] font-bold tracking-wider text-slate-200 uppercase transition-colors hover:border-accent-cyan/60 hover:text-accent-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
                    >
                        <CheckSquare size={13} aria-hidden="true" />
                        <span>{t(allVisibleSelected ? 'vault.deselectVisible' : 'vault.selectVisible')}</span>
                    </button>
                )}
                <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
                    <span className="hidden md:inline">{t('vault.indexCount')}:</span>
                    <span className="text-white tabular-nums" data-testid="vault-index-count">{indexDisplay}</span>
                </div>
            </div>
        </div>
    );
};

// Center: Holo Grid
const HoloGrid: React.FC = () => {
    const {
        activeTab, data, visibleData, hasMore, loadMore,
        loading, selectedId, handleSelect, selectedIds,
        normalizedSearchTerm, setSearchTerm, t,
    } = useVault();
    const gridScrollRef = useRef<HTMLDivElement>(null);
    const isSplitScroll = useVaultSplitScrollViewport();
    const bankKey = activeTab.toLowerCase();
    const hasSearchQuery = normalizedSearchTerm.length > 0;

    return (
        <div
            role="tabpanel"
            id={`vault-panel-${bankKey}`}
            aria-labelledby={`vault-tab-${bankKey}`}
            className="min-w-0 flex-1 flex flex-col h-full bg-[var(--dd-color-glass)] relative overflow-hidden"
        >
            {loading ? (
                <div role="status" className="flex-1 flex flex-col items-center justify-center text-accent-cyan gap-4 min-h-[300px]">
                    <Scan size={48} aria-hidden="true" className="animate-spin-slow motion-reduce:animate-none" />
                    <div className="text-xs font-mono uppercase tracking-[0.2em] animate-pulse motion-reduce:animate-none">{t('vault.loading')}</div>
                </div>
            ) : (
            <>
            <div aria-hidden="true" className="absolute inset-0 texture-weave opacity-10 pointer-events-none"></div>

            <VaultToolbar />

            {/* Grid Area */}
            <div
                ref={gridScrollRef}
                tabIndex={isSplitScroll ? -1 : undefined}
                data-testid="vault-scroll-container"
                className="flex-1 overflow-y-auto p-4 custom-scrollbar z-0 focus-visible:outline-none"
            >
                {data.length === 0 ? (
                    hasSearchQuery ? (
                        <EmptyState
                            variant="search"
                            title={t('vault.noSearchMatches')}
                            description={t('vault.noSearchMatchesDesc', { query: normalizedSearchTerm })}
                            icon={Search}
                            action={(
                                <Button variant="secondary" size="sm" onClick={() => setSearchTerm('')}>
                                    {t('vault.clearSearch')}
                                </Button>
                            )}
                        />
                    ) : (
                        <EmptyState title={t('vault.empty')} description={t('vault.emptyDesc')} icon={HardDrive} />
                    )
                ) : (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2 gap-3">
                            {visibleData.map((item, idx) => (
                                <VaultRecordCard
                                    key={item.id}
                                    item={item}
                                    idx={idx}
                                    isSelected={selectedId === item.id}
                                    isChecked={selectedIds.has(item.id)}
                                    onSelect={(id, trigger) => handleSelect(id, false, trigger)}
                                    onToggle={(id) => handleSelect(id, true)}
                                />
                            ))}
                        </div>
                        <CollectionFooter
                            loadedCount={visibleData.length}
                            totalCount={data.length}
                            hasMore={hasMore}
                            loadMoreLabel={t('vault.loadMore')}
                            onLoadMore={loadMore}
                            initialBatchSize={VAULT_BATCH_SIZE}
                            scrollContainerRef={isSplitScroll ? gridScrollRef : undefined}
                        />
                    </>
                )}
            </div>
            </>
            )}
        </div>
    );
};

// Right Panel: Deep Inspector

function InspectorSaveStatus({ notice, recordId }: { notice: SaveNotice | null; recordId: string }) {
    return (
        <p role="status" className="shrink-0 px-4 text-xs leading-relaxed text-slate-200">
            {notice?.recordId === recordId && notice.message}
        </p>
    );
}

const InspectorHeader: React.FC<{ record: DatabaseRecord }> = ({ record }) => {
    const { t, editMode, isDirty, handleStartEdit, handleCancelEdit, handleSaveEdit, closeInspector } = useVault();
    const recordTitle = record.title || t('vault.untitled');

    return (
        <div className="p-4 border-b border-slate-800 flex justify-between items-center gap-3 bg-slate-900/50 pt-safe-top">
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="p-2 bg-accent-cyan/10 rounded text-accent-cyan border border-accent-cyan/20 shrink-0">
                    <Database size={16} aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                    <div id="vault-inspector-title" className="text-xs font-bold text-white truncate" title={recordTitle}>
                        {recordTitle}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                        <span className="truncate">{record.id}</span>
                        {isDirty && (
                            <span className="shrink-0 rounded border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 uppercase">
                                {t('vault.unsavedBadge')}
                            </span>
                        )}
                    </div>
                </div>
            </div>
            <div className="flex shrink-0 gap-1">
                {!editMode ? (
                    <Button
                        size="sm"
                        variant="ghost"
                        aria-label={t('vault.modify')}
                        onClick={handleStartEdit}
                        icon={<Edit3 size={14} aria-hidden="true" />}
                    />
                ) : (
                    <>
                        <Button
                            size="sm"
                            variant="ghost"
                            aria-label={t('vault.cancelEdit')}
                            onClick={handleCancelEdit}
                            icon={<RotateCcw size={14} aria-hidden="true" />}
                        />
                        <Button
                            size="sm"
                            variant="primary"
                            aria-label={t('vault.commit')}
                            onClick={handleSaveEdit}
                            icon={<Save size={14} aria-hidden="true" />}
                        />
                    </>
                )}
                <Button
                    data-vault-inspector-close
                    size="sm"
                    variant="ghost"
                    onClick={closeInspector}
                    className="xl:hidden"
                    icon={<X size={14} aria-hidden="true" />}
                    aria-label={t('vault.closePanel')}
                />
            </div>
        </div>
    );
};

const InspectorModeBar: React.FC = () => {
    const { t, editMode, inspectorMode, setInspectorMode } = useVault();

    return (
        <div className="flex border-b border-slate-800">
            <button
                type="button"
                disabled={editMode}
                aria-pressed={!editMode && inspectorMode === 'VISUAL'}
                onClick={() => setInspectorMode('VISUAL')}
                className={`flex-1 min-h-11 py-3 text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-cyan disabled:opacity-45 disabled:cursor-not-allowed ${!editMode && inspectorMode === 'VISUAL' ? 'bg-slate-900 text-accent-cyan border-b-2 border-accent-cyan' : 'text-slate-400 hover:text-white'}`}
            >
                <Eye size={12} aria-hidden="true" /> {t('vault.visual')}
            </button>
            <button
                type="button"
                aria-pressed={editMode || inspectorMode === 'CODE'}
                onClick={() => setInspectorMode('CODE')}
                className={`flex-1 min-h-11 py-3 text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-cyan ${editMode || inspectorMode === 'CODE' ? 'bg-slate-900 text-accent-purple border-b-2 border-accent-purple' : 'text-slate-400 hover:text-white'}`}
            >
                <Terminal size={12} aria-hidden="true" /> {t('vault.source')}
            </button>
        </div>
    );
};

const DeepInspector: React.FC<{ overlay?: boolean }> = ({ overlay }) => {
    const { t } = useTranslation();
    const {
        selectedRecord, inspectorMode, editMode, editedContent, setEditedContent, saveNotice,
    } = useVault();
    if (!selectedRecord) {
        return (
            <div className="hidden xl:flex xl:w-80 2xl:w-96 shrink-0 bg-slate-950 border-l border-slate-800 flex-col items-center justify-center p-8 text-center">
                <div className="p-4 bg-slate-900/50 rounded-full mb-4 border border-slate-800 animate-pulse motion-reduce:animate-none">
                    <Lock size={32} aria-hidden="true" className="text-slate-400" />
                </div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">{t('vault.awaiting')}</h3>
                <p className="text-xs text-slate-400 mt-2 font-mono">{t('vault.awaitingDesc')}</p>
            </div>
        );
    }

    return (
        <div
            {...(overlay ? {} : { 'data-vault-inspector': '', 'data-testid': 'vault-inspector' })}
            data-vault-inspector-panel
            tabIndex={-1}
            className="relative xl:w-[380px] 2xl:w-[450px] xl:shrink-0 bg-[var(--dd-color-surface)] xl:bg-[var(--dd-color-glass)] border-l border-slate-800 flex flex-col h-full shadow-2xl animate-fade-in-left motion-reduce:animate-none"
        >
            <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r ${SECTION_HAIRLINE_CLASSES.cyan}`} />
            <div aria-hidden="true" className="xl:hidden h-1 w-12 bg-slate-700 rounded-full mx-auto my-2" />

            <InspectorHeader record={selectedRecord} />
            <InspectorModeBar />
            <InspectorSaveStatus notice={saveNotice} recordId={selectedRecord.id} />

            {/* Content Body */}
            <div className="flex-1 overflow-hidden relative pb-safe-bottom">
                {editMode || inspectorMode === 'CODE' ? (
                    <textarea
                        data-vault-inspector-editor
                        aria-label={t('vault.jsonEditorLabel')}
                        className="appearance-dark-island w-full h-full bg-[#0d1117] text-green-400 font-mono text-xs p-4 outline-none resize-none leading-relaxed"
                        value={editMode ? editedContent : JSON.stringify(selectedRecord, null, 2)}
                        onChange={e => setEditedContent(e.target.value)}
                        readOnly={!editMode}
                        spellCheck={false}
                    />
                ) : (
                    <div className="h-full overflow-y-auto p-6 bg-slate-900/20">
                        <RecordPreview record={selectedRecord} />
                    </div>
                )}
            </div>
        </div>
    );
};

// Top Bar: Telemetry
const VaultTelemetry: React.FC = () => {
    const { stats, formatBytes, handleExport, handleBatchDelete, selectedCount, isDirty } = useVault();
    const { t } = useTranslation();

    return (
        <PageHeader
            title={t('vault.title')}
            subtitle={t('vault.subtitle')}
            icon={Database}
            status={isDirty ? t('vault.unsavedChanges') : undefined}
            actions={
                <div className="flex gap-2">
                    <Button
                        variant="danger"
                        size="sm"
                        disabled={selectedCount === 0}
                        onClick={handleBatchDelete}
                        icon={<Trash2 size={14} aria-hidden="true" />}
                        className="border-red-900/50 bg-red-950/20 hover:bg-red-900/40"
                    >
                        {selectedCount > 0 ? `${t('vault.purge')} (${selectedCount})` : t('vault.purge')}
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleExport}
                        icon={<Download size={14} aria-hidden="true" />}
                    >
                        {t('vault.export')}
                    </Button>
                </div>
            }
        >
            <dl className="flex gap-8 text-sm">
                <div>
                    <dt className="text-xs text-slate-300">{t('vault.usedSpace')}</dt>
                    <dd className="font-mono font-bold tabular-nums text-white">{formatBytes(stats.usageBytes)}</dd>
                </div>
                <div>
                    <dt className="text-xs text-slate-300">{t('vault.totalFiles')}</dt>
                    <dd className="font-mono font-bold tabular-nums text-white">{stats.totalRecords}</dd>
                </div>
            </dl>
        </PageHeader>
    );
};

// --- 4. MAIN LAYOUT ---

const VaultCommandBridge: React.FC = () => {
    const { t, activeTab, handleTabChange, refreshData } = useVault();
    useVaultRouteCommands({
        t,
        activeTab,
        onSelectTab: handleTabChange,
        onRefresh: () => void refreshData(),
    });
    return null;
};

export const DatabaseManager: React.FC = () => {
    const vault = useVaultLogic();
    const backgroundInert = Boolean(vault.selectedRecord && vault.isOverlayViewport);

    return (
        <VaultContext.Provider value={vault}>
            <VaultCommandBridge />
            <PageFrame>
                <div className="contents" inert={backgroundInert}>
                    <VaultTelemetry />
                </div>
                <Card data-testid="vault-card" data-vault-overlay={vault.isOverlayViewport} className="h-auto md:h-[calc(100vh-280px)] min-h-[600px] p-0 overflow-hidden bg-slate-950 border-slate-800 shadow-2xl mt-6 relative">
                    <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r ${SECTION_HAIRLINE_CLASSES.cyan}`} />
                    <div aria-hidden="true" className="absolute inset-0 texture-weave opacity-5 pointer-events-none"></div>
                    <div className="flex h-full min-h-[600px] flex-col md:flex-row">
                        <div className="contents" inert={backgroundInert}>
                            <DataBankSelector />
                            <HoloGrid />
                        </div>
                        {!vault.isOverlayViewport && <DeepInspector />}
                    </div>
                </Card>
            </PageFrame>
            {backgroundInert && (
                <VaultInspectorDialog onClose={vault.closeInspector}><DeepInspector overlay /></VaultInspectorDialog>
            )}
        </VaultContext.Provider>
    );
};

export default DatabaseManager;
