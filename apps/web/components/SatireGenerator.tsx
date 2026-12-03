import { planForTask } from '../services/hybrid/executionAccess';
import React, {
  useState, createContext, useContext, useEffect, useMemo, useRef,
} from 'react';
import {
  RefreshCw, Check, Copy, Database, Cpu, Download, Save, Activity, Skull, Dna, Newspaper, Fingerprint, TriangleAlert, X, Sparkles,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from 'react-i18next';
import { SatireSubject, SatireArchetype, SatireParams } from '../types';
import { Button, PageFrame, PageHeader, AIDisclaimer } from './ui/Common';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  generateSatire,
  saveSatireToVault,
  loadOfflineSpecimen,
  cancelSatire,
  resetSatire,
  SATIRE_FORMATS,
  type SatireFormat,
} from '../store/slices/satireSlice';
import { PROVIDER_NAMES } from '../config/providerNames';
import { useToast } from '../contexts/ToastContext';
import { ArtifactStage } from './generator/ArtifactStage';
import { ArtifactDocument } from './generator/ArtifactRenderers';
import { NoiseField } from './generator/NoiseField';
import { RhetoricBreakdown } from './generator/RhetoricBreakdown';
import { formatSafeExportText, getOfflineSpecimen } from './generator/satireSpecimens';
import { useReducedMotion } from './ui/useReducedMotion';

const SUBJECT_META = [
  { id: 'CATS', icon: '🐈' },
  { id: 'INTERNET', icon: '🌐' },
  { id: 'FOOD', icon: '🍔' },
  { id: 'CLOUDS', icon: '☁️' },
  { id: 'OFFICE', icon: '📎' },
  { id: 'SOCKS', icon: '🧦' },
  { id: 'MATH', icon: '➗' },
  { id: 'TIME', icon: '⏰' },
] as const;

const ARCHETYPE_IDS = ['ANCIENT', 'CYBER', 'GOV', 'BIO'] as const;

function downloadTextFile(filename: string, contents: string): void {
  const blob = new Blob([contents], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let activeSatireRequest: { abort: () => void } | null = null;

// --- 1. LOGIC HOOK ---

const useSatireLogic = () => {
  const { language } = useLanguage();
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { showToast } = useToast();
  const { data: result, error, status, format: resultFormat, params: resultParams, generation } = useAppSelector(
    (state) => state.satire,
  );
  const settings = useAppSelector((state) => state.settings.config);
  const provider = settings.aiProvider;
  const canGenerate = planForTask('generateSatire', {
    provider, model: settings.aiModelVersion, ollamaEndpoint: settings.ollamaEndpoint,
    hybridExecutionMode: settings.hybridExecutionMode,
  }).primary === 'provider';
  const isFabricating = status === 'loading';
  const isRetainedAfterError = status === 'failed' && Boolean(result);

  const [subject, setSubject] = useState('CATS');
  const [archetype, setArchetype] = useState('CYBER');
  const [format, setFormat] = useState<SatireFormat>('LEAK');
  const [paranoia, setParanoia] = useState(75);
  const [copiedGen, setCopiedGen] = useState<number | null>(null);
  const generationRef = useRef(generation);
  const copyTimerRef = useRef<number | null>(null);
  const copied = copiedGen === generation && generation > 0;

  useEffect(() => {
    generationRef.current = generation;
  }, [generation]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const subjects: SatireSubject[] = useMemo(
    () => SUBJECT_META.map(({ id, icon }) => ({ id, label: t(`satire.subjects.${id}`), icon })),
    [t],
  );
  const archetypes: SatireArchetype[] = useMemo(
    () => ARCHETYPE_IDS.map((id) => ({ id, label: t(`satire.archetypes.${id}.label`), desc: t(`satire.archetypes.${id}.desc`) })),
    [t],
  );
  const activeFormat: SatireFormat = resultFormat ?? 'LEAK';

  // One request at a time; the button is disabled meanwhile, and cancel/reset aborts the request (#373).
  const handleGenerate = () => {
    if (isFabricating || !canGenerate) return;
    const subjItem = subjects.find((s) => s.id === subject);
    const archItem = archetypes.find((a) => a.id === archetype);
    const params: SatireParams = { subject, archetype, paranoia, format };
    const options = { topic: subjItem?.label, archetype: `${archItem?.label} (Style: ${format})`, paranoiaLevel: paranoia };
    activeSatireRequest = dispatch(generateSatire({ language, options, format, params }));
  };

  /** Loads a curated, harmless offline fictional specimen for the selected genre without any network call (#372). */
  const handleLoadSpecimen = () => {
    if (isFabricating) return;
    const specimen = getOfflineSpecimen(format, t);
    dispatch(loadOfflineSpecimen(specimen));
    setSubject(specimen.params.subject);
    setArchetype(specimen.params.archetype);
    setParanoia(specimen.params.paranoia);
    showToast(t('satire.ui.specimenLoaded'), 'info');
  };

  const handleCancel = () => {
    activeSatireRequest?.abort();
    activeSatireRequest = null;
    dispatch(cancelSatire());
  };

  const watermarkedExport = () => (
    result
      ? formatSafeExportText(result, {
          banner: t('satire.export.banner'),
          footer: t('satire.export.footer'),
          formatLabel: t(`satire.formats.${activeFormat.toLowerCase()}`),
        })
      : ''
  );

  const handleCopy = async () => {
    if (!result) return;
    const targetGen = generation;
    try {
      await navigator.clipboard.writeText(watermarkedExport());
      if (generationRef.current !== targetGen) return;
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      setCopiedGen(targetGen);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedGen((prev) => (prev === targetGen ? null : prev));
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      showToast(t('satire.ui.copyFailed'), 'error');
    }
  };

  const handleExportTxt = () => {
    if (!result) return;
    downloadTextFile(`disinfodesk-satire-${activeFormat.toLowerCase()}.txt`, watermarkedExport());
    showToast(t('satire.ui.exported'), 'success');
  };

  const handleSave = async () => {
    if (!result) return;
    const snapshot: SatireParams = resultParams
      ? { ...resultParams, format: resultFormat ?? resultParams.format }
      : { subject, archetype, paranoia, ...(resultFormat ? { format: resultFormat } : {}) };
    const saved = await dispatch(saveSatireToVault({ satire: result, params: snapshot }));
    const ok = saveSatireToVault.fulfilled.match(saved);
    showToast(t(ok ? 'satire.ui.saved' : 'satire.ui.saveFailed'), ok ? 'success' : 'error');
  };

  const handleReset = () => {
    activeSatireRequest?.abort();
    activeSatireRequest = null;
    dispatch(resetSatire());
  };

  return {
    t, language, subjects, archetypes, subject, setSubject, archetype, setArchetype, format, setFormat, paranoia, setParanoia,
    copied, isFabricating, isRetainedAfterError, generation,
    providerName: PROVIDER_NAMES[provider as keyof typeof PROVIDER_NAMES] ?? String(provider),
    result, resultFormat: activeFormat, resultParams, error,
    canGenerate, handleGenerate, handleLoadSpecimen, handleCancel, handleCopy, handleExportTxt, handleSave, handleReset,
  };
};

// --- 2. CONTEXT ---

const SatireContext = createContext<ReturnType<typeof useSatireLogic> | undefined>(undefined);
const useSatire = () => {
  const ctx = useContext(SatireContext);
  if (!ctx) throw new Error('Missing SatireProvider');
  return ctx;
};

// --- 3. CONTROLS ---

const ModuleSelector: React.FC<{
  options: { id: string; label: string; icon?: string; desc?: string }[];
  selected: string;
  onChange: (id: string) => void;
  title: string;
  icon: React.ElementType;
}> = ({ options, selected, onChange, title, icon: Icon }) => (
  <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
    <div className="mb-3 flex items-center gap-2 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
      <Icon size={12} aria-hidden="true" className="text-accent-cyan" /> {title}
    </div>
    <div className="grid grid-cols-2 gap-2">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          aria-pressed={selected === opt.id}
          onClick={() => onChange(opt.id)}
          className={`
            group relative overflow-hidden rounded-lg border p-2 text-left text-xs transition-all
            ${selected === opt.id
              ? 'border-accent-cyan bg-accent-cyan/10 text-white'
              : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500'}
          `}
        >
          <div className="relative z-10 flex items-center justify-between">
            <span className="flex items-center gap-2 font-bold">
              {opt.icon && <span className="opacity-80">{opt.icon}</span>}
              {opt.label}
            </span>
            {selected === opt.id && <Check size={10} aria-hidden="true" className="text-accent-cyan" />}
          </div>
          {opt.desc && <div className="mt-1 line-clamp-1 text-[10px] text-slate-400">{opt.desc}</div>}
          {selected === opt.id && <div className="absolute inset-0 animate-pulse bg-accent-cyan/5" />}
        </button>
      ))}
    </div>
  </div>
);

const ParanoiaSlider: React.FC = () => {
  const { paranoia, setParanoia, t } = useSatire();
  const glitchIntensity = (paranoia / 100) * 5;
  const glitchX = ((paranoia * 7) % 10) / 2;
  const glitchY = ((paranoia * 11) % 10) / 2;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
      <div className="mb-4 flex items-center justify-between">
        <label
          htmlFor="paranoia-slider"
          className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-slate-400 uppercase"
        >
          <Activity size={12} aria-hidden="true" className={paranoia > 80 ? 'animate-pulse text-red-400' : 'text-slate-400'} />
          {t('satire.params.paranoia')}
        </label>
        <div
          className={`font-mono text-xl font-black ${paranoia > 80 ? 'text-red-400' : 'text-accent-cyan'}`}
          style={{ textShadow: `${glitchX * glitchIntensity}px ${glitchY * glitchIntensity}px 0px rgba(255,0,255,0.45)` }}
        >
          {paranoia}%
        </div>
      </div>

      <input
        id="paranoia-slider"
        type="range"
        min="1"
        max="100"
        value={paranoia}
        aria-valuetext={`${paranoia}%`}
        onChange={(e) => setParanoia(parseInt(e.target.value, 10))}
        className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-accent-cyan"
      />

      <div className="mt-2 flex justify-between font-mono text-[9px] text-slate-400 uppercase">
        <span>{t('satire.ui.rational')}</span>
        <span>{t('satire.ui.skeptical')}</span>
        <span className="font-bold text-red-400">{t('satire.ui.unhinged')}</span>
      </div>
    </div>
  );
};

const FormatSelector: React.FC = () => {
  const { format, setFormat, t } = useSatire();

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/50 p-4">
      <div className="mb-3 flex items-center gap-2 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
        <Newspaper size={12} aria-hidden="true" className="text-accent-cyan" /> {t('satire.ui.outputFormat')}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {SATIRE_FORMATS.map((fmt) => (
          <button
            key={fmt}
            type="button"
            aria-pressed={format === fmt}
            onClick={() => setFormat(fmt)}
            className={`
              min-h-10 rounded border px-2 py-2 text-[10px] font-bold tracking-wider uppercase transition-all
              ${format === fmt
                ? 'border-white bg-white text-black shadow-[0_0_10px_rgba(255,255,255,0.3)]'
                : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-300'}
            `}
          >
            {t(`satire.formats.${fmt.toLowerCase()}`)}
          </button>
        ))}
      </div>
    </div>
  );
};

// --- 4. FABRICATION LOG & DECK ---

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
    <div role="status" className="absolute inset-0 z-50 flex flex-col items-center justify-center rounded-2xl bg-slate-950/90 font-mono backdrop-blur-lg">
      <div className="w-full max-w-md space-y-4 px-4">
        <div className="mb-6 text-center text-accent-cyan">
          <Cpu size={56} aria-hidden="true" className="mx-auto mb-4 animate-pulse" />
          <p className="font-display text-2xl font-bold tracking-widest text-inherit uppercase">{t('satire.ui.fabricatingReality')}</p>
          <p className="mt-2 text-xs text-slate-300">{t('satire.ui.waitingFor', { provider: providerName })}</p>
        </div>
        <div aria-hidden="true" className="relative h-40 overflow-hidden rounded-lg border border-slate-800 bg-black/80 p-4 shadow-2xl">
          <div className="animate-scan pointer-events-none absolute inset-0 bg-accent-cyan/5" />
          <div className="space-y-2 text-xs">
            {lines.map((line, i) => (
              <div key={`${shown}-${i}`} className={`flex gap-2 ${i === visible - 1 ? 'font-bold text-white' : 'text-slate-400'}`}>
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
    isFabricating,
    canGenerate, handleGenerate, handleLoadSpecimen, t,
  } = useSatire();

  return (
    <div className="space-y-6">
      {/* 1. Entropy */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
          <Fingerprint size={12} aria-hidden="true" className="text-accent-purple" />
          {t('satire.ui.entropySource')}
        </div>
        <NoiseField busy={isFabricating} />
        <p className="text-[11px] text-slate-400">{t('satire.ui.noiseHint')}</p>
      </div>

      {/* 2. Modules */}
      <div className="animate-fade-in-up grid grid-cols-1 gap-4 opacity-0 md:grid-cols-2" style={{ animationDelay: '100ms', animationFillMode: 'forwards' }}>
        <ModuleSelector title={t('satire.params.subject')} icon={Database} options={subjects} selected={subject} onChange={setSubject} />
        <ModuleSelector title={t('satire.params.archetype')} icon={Dna} options={archetypes} selected={archetype} onChange={setArchetype} />
      </div>

      {/* 3. Fine Tuning */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ParanoiaSlider />
        <FormatSelector />
      </div>

      {/* 4. Actions */}
      <div className="space-y-2.5">
        <Button
          onClick={handleGenerate}
          disabled={isFabricating || !canGenerate}
          variant="primary"
          size="lg"
          icon={<Skull size={20} aria-hidden="true" />}
          className={`w-full py-6 text-lg font-black tracking-[0.2em] shadow-[0_0_30px_rgba(6,182,212,0.3)] transition-all ${isFabricating ? 'opacity-60' : 'hover:scale-[1.01] hover:shadow-[0_0_40px_rgba(167,139,250,0.35)]'}`}
        >
          {t('satire.ui.initiateFabrication')}
        </Button>
        {!canGenerate && <p className="text-xs text-slate-400">{t('services.routing.policyUnavailable')}</p>}

        <Button
          onClick={handleLoadSpecimen}
          disabled={isFabricating}
          variant="secondary"
          size="sm"
          icon={<Sparkles size={14} aria-hidden="true" />}
          className="w-full py-2.5 text-xs tracking-wider"
        >
          {t('satire.ui.loadSpecimen')}
        </Button>
      </div>
    </div>
  );
};

// --- 5. RESULT VIEWER & MAIN ---

const ResultViewer: React.FC = () => {
  const {
    result, resultFormat: format, resultParams, isRetainedAfterError, generation, copied,
    handleCopy, handleExportTxt, handleReset, handleSave, t,
  } = useSatire();
  const still = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (generation > 0) {
      containerRef.current?.scrollIntoView?.({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    }
  }, [generation, still]);

  if (!result) return null;

  return (
    <div ref={containerRef} className="animate-fade-in scroll-mt-4 space-y-6">
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-slate-900/80 p-4 shadow-2xl backdrop-blur ${isRetainedAfterError ? 'border-amber-700/60' : 'border-slate-800'}`}>
        {isRetainedAfterError ? (
          <div className="flex items-center gap-2 font-mono text-xs text-amber-300">
            <TriangleAlert size={14} aria-hidden="true" /> {t('satire.ui.retainedPrevious')}
          </div>
        ) : (
          <div className="flex items-center gap-2 font-mono text-xs text-green-400">
            <Check size={14} aria-hidden="true" /> {t('satire.ui.fabricationComplete')}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={() => void handleCopy()} icon={copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}>
            {copied ? t('satire.copied') : t('satire.copy')}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleExportTxt} icon={<Download size={14} aria-hidden="true" />}>
            {t('satire.ui.exportTxt')}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void handleSave()} icon={<Save size={14} aria-hidden="true" />}>
            {t('satire.saveVault')}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleReset} icon={<RefreshCw size={14} aria-hidden="true" />}>
            {t('common.reset')}
          </Button>
        </div>
      </div>

      {/* The artifact leaves the printer; keying by generation restarts the reveal for every new fabrication. */}
      <div key={generation} className="animate-print shadow-[0_0_50px_rgba(0,0,0,0.5)]">
        <ArtifactDocument format={format} title={result.title} content={result.content} />
      </div>

      <RhetoricBreakdown format={format} params={resultParams} />
      <AIDisclaimer />
    </div>
  );
};

const FabricationErrorAlert: React.FC = () => {
  const { error, isFabricating, canGenerate, t, handleGenerate } = useSatire();
  const still = useReducedMotion();
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!error || isFabricating) return;
    alertRef.current?.scrollIntoView?.({ behavior: still ? 'auto' : 'smooth', block: 'nearest' });
  }, [error, isFabricating, still]);

  if (!error || isFabricating) return null;

  return (
    <div ref={alertRef} role="alert" className="mb-6 rounded-2xl border border-red-800/60 bg-red-950/40 p-5">
      <p className="flex items-center gap-2 font-display font-bold tracking-wider text-red-300 uppercase">
        <TriangleAlert size={18} aria-hidden="true" /> {t('satire.ui.failed')}
      </p>
      <p className="mt-2 break-words font-mono text-xs text-slate-300">{error}</p>
      <Button variant="secondary" size="sm" className="mt-4" disabled={!canGenerate} onClick={handleGenerate} icon={<RefreshCw size={14} aria-hidden="true" />}>
        {t('satire.ui.retry')}
      </Button>
    </div>
  );
};

export const SatireGenerator: React.FC = () => {
  const logic = useSatireLogic();
  const hasOutput = Boolean(logic.result || logic.error);
  const subjectLabel = logic.subjects.find(({ id }) => id === logic.subject)?.label ?? '';
  const archetypeLabel = logic.archetypes.find(({ id }) => id === logic.archetype)?.label ?? '';

  return (
    <SatireContext.Provider value={logic}>
      <PageFrame>
        <PageHeader
          title={logic.t('satire.pageTitle')}
          subtitle={logic.t('satire.pageSubtitle')}
          icon={Skull}
        />

        <div className="relative grid min-h-[600px] grid-cols-1 gap-8 lg:grid-cols-2">
          {logic.isFabricating && <FabricationLog />}

          <div className="min-w-0">
            <ConfigDeck />
          </div>

          <div className={`relative min-w-0 ${hasOutput ? 'order-first lg:order-none' : ''}`}>
            <FabricationErrorAlert />
            {!hasOutput && (
              <ArtifactStage
                format={logic.format}
                subject={subjectLabel}
                archetype={archetypeLabel}
                distortion={logic.paranoia}
              />
            )}
            <ResultViewer />
          </div>
        </div>
      </PageFrame>
    </SatireContext.Provider>
  );
};

export default SatireGenerator;
