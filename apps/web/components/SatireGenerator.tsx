
import React, {
  useState, createContext, useContext, useEffect, useMemo, useRef
} from 'react';
import { ScrambleText } from './ui/ScrambleText';
import {
  RefreshCw, Check, Database, Cpu, Save, Activity, Skull, Dna, Newspaper, Fingerprint, ShieldAlert, TriangleAlert, X
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from 'react-i18next';
import { SatireSubject, SatireArchetype, SatireParams } from '../types';
import { Button, PageFrame, PageHeader, AIDisclaimer } from './ui/Common';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { generateSatire, saveSatireToVault, cancelSatire, resetSatire, type SatireFormat } from '../store/slices/satireSlice';
import { PROVIDER_NAMES } from '../config/providerNames';
import { useToast } from '../contexts/ToastContext';
import { NoiseField } from './generator/NoiseField';
import { useReducedMotion } from './ui/useReducedMotion';

// --- 0. ASSETS & UTILS ---

const PAPER_TEXTURE = "data:image/svg+xml,%3Csvg width='100%25' height='100%25' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.5' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.05'/%3E%3C/svg%3E";

// --- 2. LOGIC HOOK ---

const useSatireLogic = () => {
    const { language } = useLanguage();
  const { t } = useTranslation();
    const dispatch = useAppDispatch();
    const { showToast } = useToast();
    const {
        data: result,
        error,
        status,
        format: resultFormat,
        params: resultParams,
    } = useAppSelector(state => state.satire);
    const provider = useAppSelector(state => state.settings.config.aiProvider);
    const isFabricating = status === 'loading';
    const isRetainedAfterError = status === 'failed' && Boolean(result);
    const activeRequestRef = useRef<{ abort: () => void } | null>(null);

    // Inputs
    const [subject, setSubject] = useState('CATS');
    const [archetype, setArchetype] = useState('CYBER');
    const [format, setFormat] = useState<SatireFormat>('LEAK');
    const [paranoia, setParanoia] = useState(75);

    // Data Maps (memoized to avoid re-creating on every render)
    const subjects: SatireSubject[] = useMemo(() => [
        { id: 'CATS', label: t('satire.subjects.CATS'), icon: '🐈' },
        { id: 'INTERNET', label: t('satire.subjects.INTERNET'), icon: '🌐' },
        { id: 'FOOD', label: t('satire.subjects.FOOD'), icon: '🍔' },
        { id: 'CLOUDS', label: t('satire.subjects.CLOUDS'), icon: '☁️' },
        { id: 'OFFICE', label: t('satire.subjects.OFFICE'), icon: '📎' },
        { id: 'SOCKS', label: t('satire.subjects.SOCKS'), icon: '🧦' },
        { id: 'MATH', label: t('satire.subjects.MATH'), icon: '➗' },
        { id: 'TIME', label: t('satire.subjects.TIME'), icon: '⏰' }
    ], [t]);

    const archetypes: SatireArchetype[] = useMemo(() => [
        { id: 'ANCIENT', label: t('satire.archetypes.ANCIENT.label'), desc: t('satire.archetypes.ANCIENT.desc') },
        { id: 'CYBER', label: t('satire.archetypes.CYBER.label'), desc: t('satire.archetypes.CYBER.desc') },
        { id: 'GOV', label: t('satire.archetypes.GOV.label'), desc: t('satire.archetypes.GOV.desc') },
        { id: 'BIO', label: t('satire.archetypes.BIO.label'), desc: t('satire.archetypes.BIO.desc') }
    ], [t]);

    // One request at a time; the button is disabled meanwhile, and cancel/reset abandons the request (#373).
    const handleGenerate = () => {
        if (isFabricating) return;
        const subjItem = subjects.find(s => s.id === subject);
        const archItem = archetypes.find(a => a.id === archetype);
        const params: SatireParams = { subject, archetype, paranoia, format };
        const options = {
            topic: subjItem?.label,
            archetype: `${archItem?.label} (Style: ${format})`,
            paranoiaLevel: paranoia
        };
        activeRequestRef.current = dispatch(generateSatire({ language, options, format, params }));
    };

    const handleCancel = () => {
        activeRequestRef.current?.abort();
        activeRequestRef.current = null;
        dispatch(cancelSatire());
    };

    const handleSave = async () => {
        if (!result) return;
        const snapshot: SatireParams = resultParams
            ? { ...resultParams, format: resultFormat ?? resultParams.format }
            : { subject, archetype, paranoia, ...(resultFormat ? { format: resultFormat } : {}) };
        const saved = await dispatch(saveSatireToVault({
            satire: result,
            params: snapshot
        }));
        showToast(t(saveSatireToVault.fulfilled.match(saved) ? 'satire.ui.saved' : 'satire.ui.saveFailed'), saveSatireToVault.fulfilled.match(saved) ? 'success' : 'error');
    };

    const handleReset = () => {
        activeRequestRef.current?.abort();
        activeRequestRef.current = null;
        dispatch(resetSatire());
    };

    return {
        t, language,
        subjects, archetypes,
        subject, setSubject,
        archetype, setArchetype,
        format, setFormat,
        paranoia, setParanoia,
        isFabricating, isRetainedAfterError,
        providerName: PROVIDER_NAMES[provider as keyof typeof PROVIDER_NAMES] ?? String(provider),
        result, resultFormat: resultFormat ?? 'LEAK', error,
        handleGenerate, handleCancel, handleSave, handleReset
    };
};

// --- 3. CONTEXT ---

const SatireContext = createContext<ReturnType<typeof useSatireLogic> | undefined>(undefined);
const useSatire = () => {
    const ctx = useContext(SatireContext);
    if (!ctx) throw new Error("Missing SatireProvider");
    return ctx;
};

// --- 4. UI COMPONENTS ---

const ModuleSelector: React.FC<{ 
    options: { id: string, label: string, icon?: string, desc?: string }[], 
    selected: string, 
    onChange: (id: string) => void,
    title: string,
    icon: React.ElementType
}> = ({ options, selected, onChange, title, icon: Icon }) => (
    <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            <Icon size={12} className="text-accent-cyan" /> {title}
        </div>
        <div className="grid grid-cols-2 gap-2">
            {options.map(opt => (
                <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected === opt.id}
                    onClick={() => onChange(opt.id)}
                    className={`
                        text-left p-2 rounded-lg border text-xs transition-all relative overflow-hidden group
                        ${selected === opt.id 
                            ? 'bg-accent-cyan/10 border-accent-cyan text-white' 
                            : 'bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-500'}
                    `}
                >
                    <div className="flex items-center justify-between relative z-10">
                        <span className="font-bold flex items-center gap-2">
                            {opt.icon && <span className="opacity-80">{opt.icon}</span>}
                            {opt.label}
                        </span>
                        {selected === opt.id && <Check size={10} aria-hidden="true" className="text-accent-cyan" />}
                    </div>
                    {opt.desc && <div className="text-[10px] text-slate-400 mt-1 line-clamp-1">{opt.desc}</div>}
                    {selected === opt.id && <div className="absolute inset-0 bg-accent-cyan/5 animate-pulse"></div>}
                </button>
            ))}
        </div>
    </div>
);

const ParanoiaSlider: React.FC = () => {
    const { paranoia, setParanoia, t } = useSatire();
    
    // Glitch effect based on level
    const glitchIntensity = (paranoia / 100) * 5;
    const glitchX = ((paranoia * 7) % 10) / 2;
    const glitchY = ((paranoia * 11) % 10) / 2;

    return (
        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
            <div className="flex justify-between items-center mb-4">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Activity size={12} className={paranoia > 80 ? "text-red-500 animate-pulse" : "text-slate-400"} />
                    {t('satire.params.paranoia')}
                </div>
                <div 
                    className={`font-mono font-black text-xl ${paranoia > 80 ? 'text-red-500' : 'text-accent-cyan'}`}
                    style={{ textShadow: `${glitchX * glitchIntensity}px ${glitchY * glitchIntensity}px 0px rgba(255,0,255,0.5)` }}
                >
                    {paranoia}%
                </div>
            </div>
            
            <input 
                type="range" 
                min="1" max="100" 
                value={paranoia} 
                onChange={(e) => setParanoia(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-accent-cyan"
            />
            
            <div className="flex justify-between mt-2 text-[9px] font-mono text-slate-400 uppercase">
                <span>{t('satire.ui.rational')}</span>
                <span>{t('satire.ui.skeptical')}</span>
                <span className="text-red-500 font-bold">{t('satire.ui.unhinged')}</span>
            </div>
        </div>
    );
};

// --- 5. ARTIFACT RENDERERS ---

const ClassifiedArtifact: React.FC<{ title: string, content: string }> = ({ title, content }) => {
    const { t } = useTranslation();

    return (
    <div className="relative bg-[#e5e5e5] text-black p-4 sm:p-8 md:p-12 font-mono shadow-2xl transform rotate-1 rounded-sm border border-slate-400 min-h-[400px] sm:min-h-[600px] overflow-hidden">
        {/* Paper Texture */}
        <div className="absolute inset-0 pointer-events-none opacity-40 mix-blend-multiply" style={{ backgroundImage: `url("${PAPER_TEXTURE}")` }}></div>
        
        {/* Header */}
        <div className="border-b-2 border-black pb-4 mb-6 flex justify-between items-end relative z-10">
            <div>
                <div className="text-xs uppercase font-bold tracking-widest mb-1">Department of [REDACTED]</div>
                <div className="text-3xl font-black uppercase tracking-tighter leading-none"><ScrambleText text={title} /></div>
            </div>
            <div className="border-2 border-red-600 text-red-600 px-2 py-1 text-xs font-bold uppercase transform -rotate-12 opacity-80">
                TOP SECRET
            </div>
        </div>

        {/* Content */}
        <div className="text-sm leading-relaxed font-bold opacity-90 whitespace-pre-wrap break-words relative z-10 columns-1 md:columns-2 gap-8">
            <span className="float-left text-4xl mr-2 font-black">"{content.charAt(0)}</span>
            <ScrambleText text={content.substring(1)} />
        </div>

        {/* Footer */}
        <div className="mt-12 pt-4 border-t border-black flex justify-between text-[10px] uppercase font-bold tracking-widest relative z-10">
            <span>{t('satire.ui.authOmega')}</span>
            <span>{t('satire.ui.destructionProtocol')}</span>
        </div>

        {/* Watermark */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-9xl font-black text-black opacity-[0.03] -rotate-45 pointer-events-none whitespace-nowrap">
            CONFIDENTIAL
        </div>
    </div>
    );
};

const DarkNetArtifact: React.FC<{ title: string, content: string }> = ({ title, content }) => (
    <div className="relative bg-[#1a1b1e] text-[#b0b3b8] p-6 rounded-md shadow-2xl font-sans min-h-[600px] border-l-4 border-accent-purple">
        <div className="flex gap-3 mb-4 border-b border-white/10 pb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-full flex items-center justify-center font-bold text-white">
                <Skull size={20} />
            </div>
            <div>
                <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">TruthSeeker_99</span>
                    <span className="text-xs bg-accent-purple/20 text-accent-purple px-1.5 rounded">OP</span>
                </div>
                <div className="text-[10px] text-slate-400">{new Date().toLocaleString()} • ID: X7z99A</div>
            </div>
        </div>

        <h2 className="text-xl font-bold text-white mb-4"><ScrambleText text={title} /></h2>
        
        <div className="bg-[#2a2b2e] p-4 rounded text-sm leading-relaxed border border-white/5 whitespace-pre-wrap break-words overflow-hidden font-mono text-green-400/90 shadow-inner">
            <span className="text-purple-400">{"> be me\n> accessing restricted archives\n\n"}</span>
            <ScrambleText text={content} />
        </div>

        <div className="mt-6 space-y-3">
            <div className="flex gap-2">
                <div className="w-6 h-6 bg-slate-700 rounded-full"></div>
                <div className="flex-1 bg-[#2a2b2e] rounded p-2 text-xs">
                    <span className="text-slate-400 font-bold block mb-1">Anon1337</span>
                    Big if true. The mainstream media won't touch this.
                </div>
            </div>
            <div className="flex gap-2">
                <div className="w-6 h-6 bg-slate-700 rounded-full"></div>
                <div className="flex-1 bg-[#2a2b2e] rounded p-2 text-xs">
                    <span className="text-slate-400 font-bold block mb-1">RedPillDispenser</span>
                    I've seen similar documents on the dark web. It's happening.
                </div>
            </div>
        </div>
    </div>
);

const TabloidArtifact: React.FC<{ title: string, content: string }> = ({ title, content }) => (
    <div className="relative bg-white text-black p-4 shadow-2xl min-h-[600px] font-serif overflow-hidden">
        <div className="absolute inset-0 texture-weave opacity-50 mix-blend-multiply pointer-events-none"></div>
        
        <div className="border-b-4 border-black mb-4 pb-2 text-center relative z-10">
            <h1 className="text-5xl font-black uppercase italic tracking-tighter text-red-600" style={{ textShadow: '2px 2px 0px black' }}>THE DAILY TRUTH</h1>
            <div className="flex justify-between text-xs font-bold border-t-2 border-black mt-2 pt-1 uppercase">
                <span>Vol. 666</span>
                <span>Final Edition</span>
                <span>Price: Your Sanity</span>
            </div>
        </div>

        <h2 className="text-4xl font-black leading-none mb-4 uppercase text-center relative z-10">
            <ScrambleText text={title} />
        </h2>

        <div className="columns-1 sm:columns-2 gap-4 text-xs text-justify font-sans relative z-10 leading-tight break-words">
            <p className="first-letter:text-4xl first-letter:font-black first-letter:float-left first-letter:mr-1">
                <ScrambleText text={content} />
            </p>
        </div>

        <div className="mt-8 border-4 border-black p-4 text-center font-black uppercase text-xl transform -rotate-2 bg-yellow-300 relative z-10 shadow-[4px_4px_0px_rgba(0,0,0,1)]">
            EXCLUSIVE REPORT!
        </div>
    </div>
);

// --- 6. MAIN LAYOUT ---

/** The comic fabrication log, while the provider writes. Its lines are jokes, not progress; it names who is at work. */
const FabricationLog: React.FC = () => {
    const { providerName, handleCancel, t } = useSatire();
    const still = useReducedMotion();
    const steps = t('satire.log', { returnObjects: true }) as string[];
    const [shown, setShown] = useState(1);
    useEffect(() => {
        if (still) return undefined;
        const timer = setInterval(() => setShown((count) => count + 1), 900);
        return () => clearInterval(timer);
    }, [still]);
    const visible = Math.min(shown, 5);
    const lines = Array.from({ length: visible }, (_, i) => steps[(shown - visible + i) % steps.length]);

    return (
        <div role="status" className="absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-lg flex flex-col items-center justify-center font-mono rounded-2xl">
            <div className="w-full max-w-md space-y-4 px-4">
                <div className="text-accent-cyan text-center mb-6">
                    <Cpu size={56} aria-hidden="true" className="mx-auto mb-4 animate-pulse" />
                    <p className="font-display text-2xl font-bold tracking-widest uppercase text-inherit">{t('satire.ui.fabricatingReality')}</p>
                    <p className="mt-2 text-xs text-slate-300">{t('satire.ui.waitingFor', { provider: providerName })}</p>
                </div>
                <div aria-hidden="true" className="bg-black/80 border border-slate-800 rounded-lg p-4 h-40 overflow-hidden relative shadow-2xl">
                    <div className="absolute inset-0 bg-accent-cyan/5 pointer-events-none animate-scan"></div>
                    <div className="space-y-2 text-xs">
                        {lines.map((line, i) => (
                            <div key={`${shown}-${i}`} className={`flex gap-2 ${i === visible - 1 ? 'text-white font-bold' : 'text-slate-400'}`}>
                                <span className="text-accent-purple">&gt;</span>
                                <span className="text-inherit">{line}</span>
                                {i === visible - 1 && <span className="animate-pulse text-inherit">_</span>}
                            </div>
                        ))}
                    </div>
                </div>
                <div className="flex justify-center pt-2">
                    <Button variant="ghost" size="sm" onClick={handleCancel} icon={<X size={14} aria-hidden="true" />}>
                        {t('common.cancel')}
                    </Button>
                </div>
            </div>
        </div>
    );
};

const ConfigDeck: React.FC = () => {
    const { 
        subjects, archetypes, 
        subject, setSubject, 
        archetype, setArchetype,
        format, setFormat,
        isFabricating,
        handleGenerate, t
    } = useSatire();

    return (
        <div className="space-y-6">
            {/* 1. Entropy */}
            <div className="space-y-2">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Fingerprint size={12} aria-hidden="true" className="text-accent-purple" />
                    {t('satire.ui.entropySource')}
                </div>
                <NoiseField busy={isFabricating} />
                <p className="text-[11px] text-slate-400">{t('satire.ui.noiseHint')}</p>
            </div>

            {/* 2. Modules */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in-up opacity-0" style={{ animationDelay: '100ms', animationFillMode: 'forwards' }}>
                <ModuleSelector 
                    title={t('satire.params.subject')} 
                    icon={Database} 
                    options={subjects} 
                    selected={subject} 
                    onChange={setSubject} 
                />
                <ModuleSelector 
                    title={t('satire.params.archetype')} 
                    icon={Dna} 
                    options={archetypes} 
                    selected={archetype} 
                    onChange={setArchetype} 
                />
            </div>

            {/* 3. Fine Tuning */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ParanoiaSlider />
                <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-3">
                        <Newspaper size={12} /> {t('satire.ui.outputFormat')}
                    </div>
                    <div className="flex gap-2">
                        {(['LEAK', 'FORUM', 'ARTICLE'] as const).map(fmt => (
                            <button
                                key={fmt}
                                type="button"
                                aria-pressed={format === fmt}
                                onClick={() => setFormat(fmt)}
                                className={`
                                    flex-1 py-2 text-[10px] font-bold uppercase tracking-wider rounded border transition-all
                                    ${format === fmt 
                                        ? 'bg-white text-black border-white shadow-[0_0_10px_rgba(255,255,255,0.3)]' 
                                        : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-300'}
                                `}
                            >
                                {fmt === 'LEAK' ? t('satire.formats.leak') : fmt === 'FORUM' ? t('satire.formats.forum') : t('satire.formats.article')}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* 4. Action */}
            <Button
                onClick={handleGenerate}
                disabled={isFabricating}
                variant="primary"
                size="lg"
                icon={<Skull size={20} aria-hidden="true" />}
                className={`w-full py-6 text-lg font-black tracking-[0.2em] shadow-[0_0_30px_rgba(6,182,212,0.3)] transition-all ${isFabricating ? 'opacity-60' : 'hover:scale-[1.01] hover:shadow-[0_0_40px_rgba(167,139,250,0.35)]'}`}
            >
                {t('satire.ui.initiateFabrication')}
            </Button>
        </div>
    );
};

const ResultViewer: React.FC = () => {
    const { result, resultFormat: format, isRetainedAfterError, handleReset, handleSave, t } = useSatire();

    if (!result) return null;

    return (
        <div className="animate-fade-in space-y-6">
            <div className={`flex justify-between items-center bg-slate-900/80 backdrop-blur p-4 rounded-xl border shadow-2xl ${isRetainedAfterError ? 'border-amber-700/60' : 'border-slate-800'}`}>
                {isRetainedAfterError ? (
                    <div className="text-xs font-mono text-amber-300 flex items-center gap-2">
                        <TriangleAlert size={14} aria-hidden="true" /> {t('satire.ui.retainedPrevious')}
                    </div>
                ) : (
                    <div className="text-xs font-mono text-green-400 flex items-center gap-2">
                        <Check size={14} aria-hidden="true" /> {t('satire.ui.fabricationComplete')}
                    </div>
                )}
                <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => void handleSave()} icon={<Save size={14} />}>{t('satire.saveVault')}</Button>
                    <Button variant="ghost" size="sm" onClick={handleReset} icon={<RefreshCw size={14} />}>{t('common.reset')}</Button>
                </div>
            </div>

            <div className="shadow-[0_0_50px_rgba(0,0,0,0.5)]">
                {format === 'LEAK' && <ClassifiedArtifact title={result.title} content={result.content} />}
                {format === 'FORUM' && <DarkNetArtifact title={result.title} content={result.content} />}
                {format === 'ARTICLE' && <TabloidArtifact title={result.title} content={result.content} />}
            </div>
            <AIDisclaimer />
        </div>
    );
};

export const SatireGenerator: React.FC = () => {
    const logic = useSatireLogic();

    return (
        <SatireContext.Provider value={logic}>
            <PageFrame>
                <PageHeader 
                    title={logic.t('satire.pageTitle')}
                    subtitle={logic.t('satire.pageSubtitle')}
                    icon={Skull}
                />

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 relative min-h-[600px]">
                    {logic.isFabricating && <FabricationLog />}
                    
                    <div className={`transition-all duration-500 ${logic.result ? 'opacity-50 blur-sm pointer-events-none lg:opacity-100 lg:blur-none lg:pointer-events-auto' : ''}`}>
                        <ConfigDeck />
                    </div>

                    <div className="relative">
                        {logic.error && !logic.isFabricating && (
                            <div role="alert" className="mb-6 rounded-2xl border border-red-800/60 bg-red-950/40 p-5">
                                <p className="flex items-center gap-2 font-display font-bold tracking-wider text-red-300 uppercase">
                                    <TriangleAlert size={18} aria-hidden="true" /> {logic.t('satire.ui.failed')}
                                </p>
                                <p className="mt-2 break-words font-mono text-xs text-slate-300">{logic.error}</p>
                                <Button variant="secondary" size="sm" className="mt-4" onClick={logic.handleGenerate} icon={<RefreshCw size={14} />}>{logic.t('satire.ui.retry')}</Button>
                            </div>
                        )}
                        {!logic.result && !logic.isFabricating && !logic.error && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-slate-700/50 rounded-2xl bg-slate-900/30 backdrop-blur-sm group">
                                <div className="relative mb-6">
                                    <div className="absolute inset-0 bg-accent-purple/10 blur-2xl rounded-full scale-150 group-hover:bg-accent-purple/20 transition-all duration-700" />
                                    <ShieldAlert size={56} className="relative text-slate-400 group-hover:text-accent-purple/60 transition-colors duration-500" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-400 uppercase tracking-[0.2em] mb-2 font-display">{logic.t('satire.ui.outputBufferEmpty')}</h3>
                                <p className="text-slate-400 text-xs font-mono max-w-xs">{logic.t('satire.ui.outputBufferHint')}</p>
                                <div className="mt-6 flex gap-3 opacity-30">
                                    <div className="h-1.5 w-8 rounded-full shimmer-loading" />
                                    <div className="h-1.5 w-12 rounded-full shimmer-loading" style={{ animationDelay: '200ms' }} />
                                    <div className="h-1.5 w-6 rounded-full shimmer-loading" style={{ animationDelay: '400ms' }} />
                                </div>
                            </div>
                        )}
                        <ResultViewer />
                    </div>
                </div>
            </PageFrame>
        </SatireContext.Provider>
    );
};

export default SatireGenerator;
