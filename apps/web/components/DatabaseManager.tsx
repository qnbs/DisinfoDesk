
import React, {
  useState, useEffect, useCallback, useMemo, useRef, createContext, useContext
} from 'react';
import { ScrambleText } from './ui/ScrambleText';

import { dbService, StorageStats } from '../services/dbService';
import {
  StoredAnalysis, StoredChat, StoredSatire, StoredMediaAnalysis
} from '../types';
import {
  Card, Button, Badge, PageFrame, PageHeader, EmptyState
} from './ui/Common';
import {
  Database, Trash2, Edit3, Save, Search, Server, FileText, MessageSquare, Skull, Lock, Download, CheckSquare, Square, Cpu, ShieldCheck, Terminal, HardDrive, Film, Eye, X, Clock, Scan
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../contexts/ToastContext';
type Tab = 'ANALYSES' | 'MEDIA' | 'CHATS' | 'SATIRES';
type DatabaseRecord = StoredAnalysis | StoredChat | StoredSatire | StoredMediaAnalysis;

// --- 0. UTILS & FX ---

/** The vault scrambles a title in binary while it is selected. */
const BINARY = '010101010101<>?#%_';

const BANK_IDS: readonly Tab[] = ['ANALYSES', 'MEDIA', 'CHATS', 'SATIRES'];

const getNextVaultTab = (current: Tab, key: string): Tab | null => {
    const idx = BANK_IDS.indexOf(current);
    const total = BANK_IDS.length;
    if (key === 'ArrowRight' || key === 'ArrowDown') return BANK_IDS[(idx + 1) % total];
    if (key === 'ArrowLeft' || key === 'ArrowUp') return BANK_IDS[(idx - 1 + total) % total];
    if (key === 'Home') return BANK_IDS[0];
    if (key === 'End') return BANK_IDS[total - 1];
    return null;
};

const STORE_NAME_MAP: Record<Tab, 'analyses' | 'media_analyses' | 'chats' | 'satires'> = {
    ANALYSES: 'analyses',
    MEDIA: 'media_analyses',
    CHATS: 'chats',
    SATIRES: 'satires',
};

const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${['B', 'KB', 'MB', 'GB'][i]}`;
};

const isMobileViewport = (): boolean =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 767px)').matches;

const getRecordSummary = (record: StoredAnalysis | StoredMediaAnalysis): string | null => {
    const { data } = record;
    if (!data || typeof data !== 'object') return null;
    if ('fullDescription' in data && data.fullDescription) return data.fullDescription;
    if ('plotSummary' in data && data.plotSummary) return data.plotSummary;
    return null;
};

// --- 1. LOGIC HOOK ---

const useVaultLogic = () => {
    const { t } = useTranslation();
    const { showToast } = useToast();
    
    const [activeTab, setActiveTab] = useState<Tab>('ANALYSES');
    const [data, setData] = useState<DatabaseRecord[]>([]);
    const [stats, setStats] = useState<StorageStats>({ usageBytes: 0, recordCounts: { analyses: 0, media_analyses: 0, chats: 0, satires: 0, app_state: 0, blob_storage: 0 }, totalRecords: 0, encrypted: true, compressionRatio: 0 });
    const [loading, setLoading] = useState(false);
    
    // Selection & Viewing
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [searchTerm, setSearchTerm] = useState('');
    const [inspectorMode, setInspectorMode] = useState<'VISUAL' | 'CODE'>('VISUAL');

    // Editing State
    const [editMode, setEditMode] = useState(false);
    const [editedContent, setEditedContent] = useState('');
    const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

    // Load Data
    const refreshData = useCallback(async () => {
        setLoading(true);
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

    const handleTabChange = (tab: Tab) => {
        setActiveTab(tab);
        setSelectedId(null);
        setSelectedIds(new Set());
        setSearchTerm('');
        setEditMode(false);
    };

    const closeInspector = useCallback(() => {
        setSelectedId(null);
        setEditMode(false);
        if (isMobileViewport() && lastTriggerRef.current?.isConnected) {
            lastTriggerRef.current.focus();
        }
    }, []);

    const handleSelect = (id: string, multi: boolean, trigger?: HTMLButtonElement | null) => {
        if (multi) {
            const newSet = new Set(selectedIds);
            if (newSet.has(id)) newSet.delete(id);
            else newSet.add(id);
            setSelectedIds(newSet);
            return;
        }
        if (trigger) lastTriggerRef.current = trigger;
        if (selectedId === id) return;
        setSelectedId(id);
        setEditMode(false);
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
        try {
            const parsed: unknown = JSON.parse(editedContent);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                showToast(t('vault.invalidJsonToast'), 'error');
                return;
            }
            const updatedItem = { ...(parsed as Record<string, unknown>), id: selectedId } as DatabaseRecord;
            await dbService.put(STORE_NAME_MAP[activeTab], updatedItem);
            setEditMode(false);
            showToast(t('vault.savedToast'), 'success');
            void refreshData();
        } catch {
            showToast(t('vault.invalidJsonToast'), 'error');
        }
    };

    const handleExport = async () => {
        const blob = await dbService.exportFullDatabase();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `vault_dump_${Date.now()}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(t('vault.exportedToast'), 'success');
    };

    const filteredData = useMemo(() => {
        const term = searchTerm.toLowerCase();
        return data.filter(item =>
            item.title?.toLowerCase().includes(term) ||
            item.id.toLowerCase().includes(term)
        );
    }, [data, searchTerm]);

    const selectedRecord = useMemo(() => data.find(d => d.id === selectedId), [data, selectedId]);
    const selectedCount = selectedIds.size;

    return {
        t, activeTab, handleTabChange, closeInspector,
        stats, loading, data: filteredData,
        selectedId, selectedRecord, selectedIds, selectedCount,
        handleSelect, handleBatchDelete, handleSaveEdit, handleExport,
        searchTerm, setSearchTerm,
        inspectorMode, setInspectorMode,
        editMode, setEditMode, editedContent, setEditedContent,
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

// Left Panel: Data Banks
const DataBankSelector: React.FC = () => {
    const { activeTab, handleTabChange, stats, t } = useVault();
    const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

    const banks: { id: Tab; label: string; icon: React.ElementType; color: string }[] = [
        { id: 'ANALYSES', label: t('vault.tabs.analyses'), icon: FileText, color: 'bg-accent-cyan' },
        { id: 'MEDIA', label: t('vault.tabs.media'), icon: Film, color: 'bg-accent-purple' },
        { id: 'CHATS', label: t('vault.tabs.chats'), icon: MessageSquare, color: 'bg-green-500' },
        { id: 'SATIRES', label: t('vault.tabs.satires'), icon: Skull, color: 'bg-yellow-500' },
    ];

    const maxCount = Math.max(...(Object.values(stats.recordCounts) as number[]), 1);

    const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, current: Tab) => {
        const next = getNextVaultTab(current, e.key);
        if (!next) return;
        e.preventDefault();
        handleTabChange(next);
        tabRefs.current[next]?.focus();
    };

    return (
        <div
            role="tablist"
            aria-label={t('vault.directory')}
            className="flex md:flex-col gap-2 p-2 md:p-4 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-950/50 backdrop-blur-xl w-full md:w-64 shrink-0 overflow-x-auto md:overflow-visible"
        >
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 items-center gap-2 hidden md:flex">
                <Server size={12} aria-hidden="true" /> {t('vault.directory')}
            </div>
            {banks.map(bank => {
                const count = stats.recordCounts[STORE_NAME_MAP[bank.id]] || 0;
                const percent = (count / maxCount) * 100;
                const isActive = activeTab === bank.id;
                const bankKey = bank.id.toLowerCase();

                return (
                    <button
                        key={bank.id}
                        ref={el => { tabRefs.current[bank.id] = el; }}
                        id={`vault-tab-${bankKey}`}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-controls={isActive ? `vault-panel-${bankKey}` : undefined}
                        tabIndex={isActive ? 0 : -1}
                        onClick={() => handleTabChange(bank.id)}
                        onKeyDown={e => handleTabKeyDown(e, bank.id)}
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
                            <span className="font-mono text-[10px] md:text-xs font-bold text-slate-400">{count}</span>
                        </div>
                        <span className={`block text-[10px] md:text-xs font-bold uppercase tracking-wider relative z-10 text-center md:text-left ${isActive ? 'text-white' : 'text-slate-400'}`}>
                            {bank.label}
                        </span>
                        {isActive && <div aria-hidden="true" className="absolute inset-0 bg-white/5 animate-pulse motion-reduce:animate-none pointer-events-none" />}
                    </button>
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

// Center: Holo Grid
const HoloGrid: React.FC = () => {
    const { activeTab, data, loading, selectedId, handleSelect, searchTerm, setSearchTerm, selectedIds, t } = useVault();
    const bankKey = activeTab.toLowerCase();

    return (
        <div
            role="tabpanel"
            id={`vault-panel-${bankKey}`}
            aria-labelledby={`vault-tab-${bankKey}`}
            className="flex-1 flex flex-col h-full bg-[#050b14] relative overflow-hidden"
        >
            {loading ? (
                <div role="status" className="flex-1 flex flex-col items-center justify-center text-accent-cyan gap-4 min-h-[300px]">
                    <Scan size={48} aria-hidden="true" className="animate-spin-slow motion-reduce:animate-none" />
                    <div className="text-xs font-mono uppercase tracking-[0.2em] animate-pulse motion-reduce:animate-none">{t('vault.loading')}</div>
                </div>
            ) : (
            <>
            <div aria-hidden="true" className="absolute inset-0 texture-weave opacity-10 pointer-events-none"></div>
            
            {/* Toolbar */}
            <div className="p-4 border-b border-slate-800 flex gap-4 items-center bg-slate-900/80 backdrop-blur-sm z-10">
                <div className="relative flex-1 group">
                    <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-accent-cyan transition-colors" size={14} />
                    <input 
                        type="text" 
                        aria-label={t('vault.searchPlaceholder')}
                        placeholder={t('vault.searchPlaceholder')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-4 py-2 text-xs text-white font-mono focus:border-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan outline-none transition-all placeholder-slate-400"
                    />
                </div>
                <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
                    <span className="hidden md:inline">{t('vault.indexCount')}:</span>
                    <span className="text-white">{data.length}</span>
                </div>
            </div>

            {/* Grid Area */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar z-0">
                {data.length === 0 ? (
                    <EmptyState title={t('vault.empty')} description={t('vault.emptyDesc')} icon={HardDrive} />
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {data.map((item, idx) => {
                            const isSelected = selectedId === item.id;
                            const isChecked = selectedIds.has(item.id);
                            const title = item.title || t('vault.untitled');
                            return (
                                <div 
                                    key={item.id}
                                    className={`
                                        group relative rounded-lg border transition-all duration-200 overflow-hidden
                                        ${isSelected 
                                            ? 'bg-accent-cyan/10 border-accent-cyan shadow-[0_0_15px_rgba(6,182,212,0.2)]' 
                                            : 'bg-slate-900/40 border-slate-800 hover:border-slate-600 hover:bg-slate-900/80'}
                                    `}
                                    style={{ animationDelay: `${idx * 20}ms` }}
                                >
                                    <button
                                        type="button"
                                        onClick={(e) => handleSelect(item.id, false, e.currentTarget)}
                                        aria-current={isSelected ? 'true' : undefined}
                                        className="w-full p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-cyan"
                                    >
                                        <div className="flex justify-between items-start mb-2 pr-8">
                                            <span className={`p-1.5 rounded-md ${isSelected ? 'bg-accent-cyan text-slate-900' : 'bg-slate-950 text-slate-400 group-hover:text-white'}`}>
                                                <FileText size={14} aria-hidden="true" />
                                            </span>
                                        </div>
                                        <span className="block text-xs font-bold text-slate-200 truncate mb-1 font-mono group-hover:text-accent-cyan transition-colors">
                                            <ScrambleText text={title} active={isSelected} alphabet={BINARY} step={0.5} intervalMs={30} startEmpty={false} />
                                        </span>
                                        <div className="flex justify-between items-end mt-2 pt-2 border-t border-slate-800/50">
                                            <span className="text-[9px] text-slate-400 font-mono truncate max-w-[80px]">{item.id}</span>
                                            <span className="text-[9px] text-slate-400 font-mono flex items-center gap-1">
                                                <Clock size={8} aria-hidden="true" /> {new Date(item.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                            </span>
                                        </div>
                                    </button>
                                    <button 
                                        type="button"
                                        aria-pressed={isChecked}
                                        aria-label={t('vault.toggleSelect', { title })}
                                        onClick={() => handleSelect(item.id, true)}
                                        className={`absolute top-3 right-3 p-1.5 rounded outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan hover:text-accent-cyan transition-colors ${isChecked ? 'text-accent-cyan' : 'text-slate-400'}`}
                                    >
                                        {isChecked ? <CheckSquare size={16} aria-hidden="true" /> : <Square size={16} aria-hidden="true" />}
                                    </button>
                                    {isSelected && <div aria-hidden="true" className="absolute inset-0 bg-accent-cyan/5 animate-pulse motion-reduce:animate-none pointer-events-none" />}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
            </>
            )}
        </div>
    );
};

// Right Panel: Deep Inspector
const RecordPreview: React.FC<{ record: DatabaseRecord }> = ({ record }) => {
    const { t } = useTranslation();
    if ('messages' in record) {
        return (
            <div className="space-y-4">
                <Badge label={t('vault.chatLog')} className="bg-green-500/10 text-green-400 border-green-500/30" />
                {record.messages.map((m, i) => (
                    <div key={i} className={`p-3 rounded-lg text-xs ${m.role === 'user' ? 'bg-slate-800 ml-8 border border-slate-700' : 'bg-slate-900 mr-8 border border-slate-800'}`}>
                        <div className="font-bold text-[9px] mb-1 opacity-50 uppercase">{m.role}</div>
                        <div className="text-slate-300 whitespace-pre-wrap">{m.text}</div>
                    </div>
                ))}
            </div>
        );
    }
    if ('content' in record) {
        return (
            <div className="bg-[#f4f4f5] text-black p-6 font-serif shadow-xl rounded-sm">
                <div className="inline-block mb-3 bg-black text-white px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest">
                    {t('satire.ui.fictionalStamp')}
                </div>
                <h2 className="font-black text-xl mb-4 uppercase border-b-2 border-black pb-2">{record.title}</h2>
                <div className="text-sm leading-relaxed whitespace-pre-wrap">{record.content}</div>
            </div>
        );
    }
    const summary = getRecordSummary(record);
    return (
        <div className="space-y-4">
            <div className="bg-slate-950 border border-slate-800 p-4 rounded-lg">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                    <Cpu size={12} aria-hidden="true" /> {t('vault.metadata')}
                </h4>
                <div className="grid grid-cols-2 gap-4">
                    <div><div className="text-[9px] text-slate-400">ID</div><div className="text-xs font-mono text-slate-300">{record.id}</div></div>
                    <div><div className="text-[9px] text-slate-400">{t('vault.size')}</div><div className="text-xs font-mono text-slate-300">{JSON.stringify(record).length} B</div></div>
                </div>
            </div>
            {summary && (
                <div className="bg-slate-950/50 border border-slate-800/50 p-4 rounded-lg">
                    <div className="text-xs text-slate-300 leading-relaxed font-sans whitespace-pre-wrap">{summary}</div>
                </div>
            )}
        </div>
    );
};

const DeepInspector: React.FC = () => {
    const { t } = useTranslation();
    const { 
        selectedRecord, closeInspector, inspectorMode, setInspectorMode, 
        editMode, setEditMode, editedContent, setEditedContent, handleSaveEdit 
    } = useVault();
    const closeBtnRef = useRef<HTMLButtonElement | null>(null);

    useEffect(() => {
        if (selectedRecord && isMobileViewport()) {
            closeBtnRef.current?.focus();
        }
    }, [selectedRecord]);

    if (!selectedRecord) {
        return (
            <div className="hidden lg:flex w-96 bg-slate-950 border-l border-slate-800 flex-col items-center justify-center p-8 text-center">
                <div className="p-4 bg-slate-900/50 rounded-full mb-4 border border-slate-800 animate-pulse motion-reduce:animate-none">
                    <Lock size={32} aria-hidden="true" className="text-slate-400" />
                </div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">{t('vault.awaiting')}</h3>
                <p className="text-xs text-slate-400 mt-2 font-mono">{t('vault.awaitingDesc')}</p>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 md:static md:z-auto md:w-[450px] bg-[#020617] border-l border-slate-800 flex flex-col h-full shadow-2xl animate-fade-in-left">
            <div aria-hidden="true" className="md:hidden h-1 w-12 bg-slate-700 rounded-full mx-auto my-2" />

            {/* Header */}
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/50 pt-safe-top">
                <div className="flex items-center gap-3 overflow-hidden">
                    <div className="p-2 bg-accent-cyan/10 rounded text-accent-cyan border border-accent-cyan/20">
                        <Database size={16} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate max-w-[150px]">{selectedRecord.title || t('vault.untitled')}</div>
                        <div className="text-[9px] text-slate-400 font-mono">{selectedRecord.id}</div>
                    </div>
                </div>
                <div className="flex gap-1">
                    {!editMode ? (
                        <Button
                            size="sm"
                            variant="ghost"
                            aria-label={t('vault.modify')}
                            onClick={() => { setEditMode(true); setEditedContent(JSON.stringify(selectedRecord, null, 2)); }}
                            icon={<Edit3 size={14} aria-hidden="true" />}
                        />
                    ) : (
                        <Button
                            size="sm"
                            variant="primary"
                            aria-label={t('vault.commit')}
                            onClick={handleSaveEdit}
                            icon={<Save size={14} aria-hidden="true" />}
                        />
                    )}
                    <Button
                        ref={closeBtnRef}
                        size="sm"
                        variant="ghost"
                        onClick={closeInspector}
                        className="md:hidden"
                        icon={<X size={14} aria-hidden="true" />}
                        aria-label={t('vault.closePanel')}
                    />
                </div>
            </div>

            {/* Mode Switcher */}
            <div className="flex border-b border-slate-800">
                <button 
                    type="button"
                    aria-pressed={inspectorMode === 'VISUAL'}
                    onClick={() => setInspectorMode('VISUAL')} 
                    className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-cyan ${inspectorMode === 'VISUAL' ? 'bg-slate-900 text-accent-cyan border-b-2 border-accent-cyan' : 'text-slate-400 hover:text-white'}`}
                >
                    <Eye size={12} aria-hidden="true" /> {t('vault.visual')}
                </button>
                <button 
                    type="button"
                    aria-pressed={inspectorMode === 'CODE'}
                    onClick={() => setInspectorMode('CODE')} 
                    className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-cyan ${inspectorMode === 'CODE' ? 'bg-slate-900 text-accent-purple border-b-2 border-accent-purple' : 'text-slate-400 hover:text-white'}`}
                >
                    <Terminal size={12} aria-hidden="true" /> {t('vault.source')}
                </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-hidden relative pb-safe-bottom">
                {editMode || inspectorMode === 'CODE' ? (
                    <textarea 
                        aria-label={t('vault.jsonEditorLabel')}
                        className="w-full h-full bg-[#0d1117] text-green-400 font-mono text-xs p-4 outline-none resize-none leading-relaxed"
                        value={editMode ? editedContent : JSON.stringify(selectedRecord, null, 2)}
                        onChange={e => editMode && setEditedContent(e.target.value)}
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
    const { stats, formatBytes, handleExport, handleBatchDelete, selectedCount } = useVault();
    const { t } = useTranslation();

    return (
        <PageHeader 
            title={t('vault.title')}
            subtitle={t('vault.subtitle')}
            icon={Database}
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
                    <dd className="font-mono font-bold text-white">{formatBytes(stats.usageBytes)}</dd>
                </div>
                <div>
                    <dt className="text-xs text-slate-300">{t('vault.totalFiles')}</dt>
                    <dd className="font-mono font-bold text-white">{stats.totalRecords}</dd>
                </div>
            </dl>
        </PageHeader>
    );
};

// --- 4. MAIN LAYOUT ---

export const DatabaseManager: React.FC = () => {
    return (
        <VaultContext.Provider value={useVaultLogic()}>
            <PageFrame>
                <VaultTelemetry />
                <Card className="h-auto md:h-[calc(100vh-280px)] min-h-[600px] p-0 overflow-hidden bg-slate-950 border-slate-800 shadow-2xl mt-6 relative">
                    <div aria-hidden="true" className="absolute inset-0 texture-weave opacity-5 pointer-events-none"></div>
                    <div className="flex h-full min-h-[600px] flex-col md:flex-row">
                        <DataBankSelector />
                        <HoloGrid />
                        <DeepInspector />
                    </div>
                </Card>
            </PageFrame>
        </VaultContext.Provider>
    );
};

export default DatabaseManager;
