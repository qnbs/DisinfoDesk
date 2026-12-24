import { planForTask } from '../services/hybrid/executionAccess';
import { useMissingKey } from '../hooks/useMissingKey';
import { NoKeyNotice } from './ui/NoKeyNotice';
import React, {
  useState, useCallback, createContext, useContext, useEffect, useMemo, useRef,
} from 'react';
import {
  RefreshCw, Check, Copy, Cpu, Download, Save, Skull, Fingerprint, TriangleAlert, X, Sparkles,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from 'react-i18next';
import type { SatireParams, StoredSatire } from '../types';
import { MadeByNote } from './ui/MadeByNote';
import { madeByParts } from '../utils/madeBy';
import { Button, PageFrame, PageHeader, AIDisclaimer } from './ui/Common';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  generateSatire,
  saveSatireToVault,
  loadOfflineSpecimen,
  reopenSavedSatire,
  cancelSatire,
  resetSatire,
  isSatireFormat,
  resolveStoredFormat,
  type SatireFormat,
} from '../store/slices/satireSlice';
import { dbService } from '../services/dbService';
import { PROVIDER_NAMES } from '../config/providerNames';
import { safeErrorText } from '../utils/providerErrors';
import { useToast } from '../contexts/ToastContext';
import { ArtifactStage } from './generator/ArtifactStage';
import { ArtifactDocument } from './generator/ArtifactRenderers';
import {
  ArchetypePicker,
  FormatSelector,
  ParanoiaSlider,
  SubjectCatalogPicker,
  type SelectableArchetype,
} from './generator/ConfigDeckPanels';
import { NoiseField } from './generator/NoiseField';
import { RhetoricBreakdown } from './generator/RhetoricBreakdown';
import {
  DEFAULT_SATIRE_ARCHETYPE,
  DEFAULT_SATIRE_SUBJECT,
  isActiveSubjectId,
  isKnownArchetype,
  resolveSatireArchetypeLabel,
  resolveSatireOriginLabel,
  resolveSatireSubjectLabel,
  resolveSatireSubjectPremise,
  SATIRE_ARCHETYPE_IDS,
  type SatireArchetypeId,
  type SatireSubjectId,
} from '../utils/satireCatalog';
import {
  formatSafeExportText,
  getOfflineSpecimen,
  getOfflineSpecimenById,
  type CuratedSpecimenId,
} from './generator/satireSpecimens';
import { StudioArchiveShelf } from './generator/StudioArchiveShelf';
import { useReducedMotion } from './ui/useReducedMotion';
import { useGeneratorRouteCommands } from '../hooks/useWorkspaceRouteCommands';

function mergeSavedSatires(
  current: readonly StoredSatire[],
  incoming: readonly StoredSatire[],
): StoredSatire[] {
  const byId = new Map<string, StoredSatire>();
  for (const item of incoming) byId.set(item.id, item);
  for (const item of current) byId.set(item.id, item);
  return [...byId.values()].sort((a, b) => b.timestamp - a.timestamp);
}

function useSavedSatires() {
  const [savedRecords, setSavedRecords] = useState<StoredSatire[]>([]);

  const prependSaved = useCallback((record: StoredSatire) => {
    setSavedRecords((prev) => mergeSavedSatires([record], prev));
  }, []);

  useEffect(() => {
    let active = true;
    if (typeof dbService.getAll !== 'function') return undefined;
    dbService.getAll<StoredSatire>('satires')
      .then((records) => {
        if (active) setSavedRecords((prev) => mergeSavedSatires(prev, records));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return { savedRecords, prependSaved };
}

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
  const missingKey = useMissingKey('generateSatire');
  const canGenerate = missingKey === null && planForTask('generateSatire', {
    provider, model: settings.aiModelVersion, ollamaEndpoint: settings.ollamaEndpoint,
    hybridExecutionMode: settings.hybridExecutionMode,
  }).primary === 'provider';
  const isFabricating = status === 'loading';
  const isRetainedAfterError = status === 'failed' && Boolean(result);

  const [subject, setSubject] = useState<SatireSubjectId>(DEFAULT_SATIRE_SUBJECT);
  const [archetype, setArchetype] = useState<SatireArchetypeId>(DEFAULT_SATIRE_ARCHETYPE);
  const [format, setFormat] = useState<SatireFormat>('LEAK');
  const [paranoia, setParanoia] = useState(75);
  const [copiedGen, setCopiedGen] = useState<number | null>(null);
  const { savedRecords, prependSaved } = useSavedSatires();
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

  const archetypes: SelectableArchetype[] = useMemo(
    () => SATIRE_ARCHETYPE_IDS.map((id) => ({
      id,
      label: t(`satire.archetypes.${id}.label`),
      desc: t(`satire.archetypes.${id}.desc`),
    })),
    [t],
  );
  const activeFormat: SatireFormat = resultFormat ?? 'LEAK';

  // One request at a time; the button is disabled meanwhile, and cancel/reset aborts the request (#373).
  const handleGenerate = () => {
    if (isFabricating || !canGenerate) return;
    const subjLabel = resolveSatireSubjectLabel(subject, t);
    const subjPremise = resolveSatireSubjectPremise(subject, t);
    const archItem = archetypes.find((a) => a.id === archetype);
    const params: SatireParams = { subject, archetype, paranoia, format, origin: 'provider' };
    const options = {
      topic: subjPremise ? `${subjLabel} — ${subjPremise}` : subjLabel,
      archetype: archItem ? `${archItem.label}: ${archItem.desc} (Style: ${format})` : `${archetype} (Style: ${format})`,
      paranoiaLevel: paranoia,
    };
    activeSatireRequest = dispatch(generateSatire({ language, options, format, params }));
  };

  const applySpecimenParams = (params: SatireParams) => {
    if (isActiveSubjectId(params.subject)) setSubject(params.subject);
    if (isKnownArchetype(params.archetype)) setArchetype(params.archetype);
    if (isSatireFormat(params.format)) setFormat(params.format);
    if (Number.isFinite(params.paranoia)) setParanoia(params.paranoia);
  };

  /** Loads a curated, harmless offline fictional specimen matching the selected format/archetype (#372). */
  const handleLoadSpecimen = () => {
    if (isFabricating) return;
    const specimen = getOfflineSpecimen(format, t, archetype);
    dispatch(loadOfflineSpecimen(specimen));
    applySpecimenParams(specimen.params);
    showToast(t('satire.ui.specimenLoaded'), 'info');
  };

  const handleSelectSpecimen = (id: CuratedSpecimenId) => {
    if (isFabricating) return;
    const specimen = getOfflineSpecimenById(id, t);
    dispatch(loadOfflineSpecimen(specimen));
    applySpecimenParams(specimen.params);
    showToast(t('satire.ui.specimenLoaded'), 'info');
  };

  const handleReopenSaved = (record: StoredSatire) => {
    if (isFabricating) return;
    const resolvedFormat = resolveStoredFormat(record.params?.format);
    dispatch(reopenSavedSatire(record));
    setFormat(resolvedFormat);
    if (record.params) applySpecimenParams({ ...record.params, format: resolvedFormat });
    showToast(t('satire.ui.reopenedToast'), 'info');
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
          footer: [t('satire.export.footer'), ...(result.madeBy ? madeByParts(result.madeBy, language) : [])].join('\n'),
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
    const snapshot: SatireParams | undefined = resultParams
      ? { ...resultParams, format: resultFormat ?? resultParams.format }
      : undefined;
    const saved = await dispatch(saveSatireToVault({ satire: result, params: snapshot }));
    const ok = saveSatireToVault.fulfilled.match(saved);
    if (ok) prependSaved(saved.payload);
    showToast(t(ok ? 'satire.ui.saved' : 'satire.ui.saveFailed'), ok ? 'success' : 'error');
  };

  const handleReset = () => {
    activeSatireRequest?.abort();
    activeSatireRequest = null;
    dispatch(resetSatire());
  };

  return {
    t, language, archetypes, subject, setSubject, archetype, setArchetype, format, setFormat, paranoia, setParanoia,
    copied, isFabricating, isRetainedAfterError, generation,
    providerName: PROVIDER_NAMES[provider as keyof typeof PROVIDER_NAMES] ?? String(provider),
    result, resultFormat: activeFormat, resultParams, error, savedRecords,
    canGenerate, missingKey, handleGenerate, handleLoadSpecimen, handleSelectSpecimen, handleReopenSaved,
    handleCancel, handleCopy, handleExportTxt, handleSave, handleReset,
  };
};

// --- 2. CONTEXT ---

const SatireContext = createContext<ReturnType<typeof useSatireLogic> | undefined>(undefined);
const useSatire = () => {
  const ctx = useContext(SatireContext);
  if (!ctx) throw new Error('Missing SatireProvider');
  return ctx;
};

// --- 3. FABRICATION LOG & DECK ---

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
          <Cpu size={56} aria-hidden="true" className="mx-auto mb-4 animate-pulse motion-reduce:animate-none" />
          <p className="font-display text-2xl font-bold tracking-widest text-inherit uppercase">{t('satire.ui.fabricatingReality')}</p>
          <p className="mt-2 text-xs text-slate-300">{t('satire.ui.waitingFor', { provider: providerName })}</p>
        </div>
        <div aria-hidden="true" className="relative h-40 overflow-hidden rounded-lg border border-slate-800 bg-black/80 p-4 shadow-2xl">
          <div className="animate-scan motion-reduce:animate-none pointer-events-none absolute inset-0 bg-accent-cyan/5" />
          <div className="space-y-2 text-xs">
            {lines.map((line, i) => (
              <div key={`${shown}-${i}`} className={`flex gap-2 ${i === visible - 1 ? 'font-bold text-white' : 'text-slate-400'}`}>
                <span className="text-accent-purple">&gt;</span>
                <span className="text-inherit">{line}</span>
                {i === visible - 1 && <span className="animate-pulse motion-reduce:animate-none text-inherit">_</span>}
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
    archetypes,
    subject, setSubject,
    archetype, setArchetype,
    paranoia, setParanoia,
    format, setFormat,
    isFabricating,
    canGenerate, missingKey, handleGenerate, handleLoadSpecimen, t,
  } = useSatire();

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
          <Fingerprint size={12} aria-hidden="true" className="text-accent-purple" />
          {t('satire.ui.entropySource')}
        </div>
        <NoiseField busy={isFabricating} />
        <p className="text-[11px] text-slate-400">{t('satire.ui.noiseHint')}</p>
      </div>

      <SubjectCatalogPicker selected={subject} onChange={setSubject} />
      <ArchetypePicker
        archetypes={archetypes}
        selected={archetype}
        onChange={setArchetype}
        onSelectExampleSubject={setSubject}
      />

      <div className="space-y-4">
        <ParanoiaSlider paranoia={paranoia} onChange={setParanoia} />
        <FormatSelector format={format} onChange={setFormat} />
      </div>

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
        {missingKey && <NoKeyNotice provider={missingKey} onWithoutAI={handleLoadSpecimen} withoutAIText={t('services.noKey.examples')} />}
        {!canGenerate && missingKey === null && <p className="text-xs text-slate-400">{t('services.routing.policyUnavailable')}</p>}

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

// --- 4. RESULT VIEWER & MAIN ---

const ResultStatusHeader: React.FC = () => {
  const { isFabricating, isRetainedAfterError, resultParams, t } = useSatire();
  const originLabel = resolveSatireOriginLabel(resultParams?.origin, t);

  if (isRetainedAfterError) {
    return (
      <div className="space-y-1">
        <div className="flex items-center gap-2 font-mono text-xs text-amber-300">
          <TriangleAlert size={14} aria-hidden="true" /> {t('satire.ui.retainedPrevious')}
        </div>
        {originLabel && <div className="font-mono text-[10px] tracking-wider text-accent-purple uppercase">{originLabel}</div>}
      </div>
    );
  }

  if (isFabricating) {
    return (
      <div className="flex items-center gap-2 font-mono text-xs text-accent-cyan">
        <Cpu size={14} aria-hidden="true" /> {t('satire.ui.fabricatingReality')}
      </div>
    );
  }

  if (resultParams?.origin === 'specimen') {
    return (
      <div className="flex items-center gap-2 font-mono text-xs text-accent-purple">
        <Sparkles size={14} aria-hidden="true" /> {t('satire.ui.specimenOrigin')}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 font-mono text-xs text-green-400">
        <Check size={14} aria-hidden="true" /> {t('satire.ui.fabricationComplete')}
      </div>
      {originLabel && <div className="font-mono text-[10px] tracking-wider text-accent-purple uppercase">{originLabel}</div>}
    </div>
  );
};

const ResultActionBar: React.FC = () => {
  const { copied, handleCopy, handleExportTxt, handleSave, handleReset, t } = useSatire();
  const copyIcon = copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />;

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="ghost" size="sm" onClick={() => void handleCopy()} icon={copyIcon}>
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
  );
};

const ResultViewer: React.FC = () => {
  const { result, resultFormat: format, resultParams, isRetainedAfterError, generation } = useSatire();
  const still = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (generation > 0) {
      containerRef.current?.scrollIntoView?.({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    }
  }, [generation, still]);

  if (!result) return null;

  const borderTone = isRetainedAfterError ? 'border-amber-700/60' : 'border-slate-800';

  return (
    <div ref={containerRef} className="animate-fade-in motion-reduce:animate-none scroll-mt-4 space-y-6">
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-slate-900/80 p-4 shadow-2xl backdrop-blur ${borderTone}`}>
        <ResultStatusHeader />
        <ResultActionBar />
      </div>

      {/* The artifact leaves the printer; keying by generation restarts the reveal for every new fabrication. */}
      <div key={generation} className="animate-print motion-reduce:animate-none shadow-[0_0_50px_rgba(0,0,0,0.5)]">
        <ArtifactDocument format={format} title={result.title} content={result.content} />
      </div>

      <RhetoricBreakdown
        format={format}
        params={resultParams}
        title={result.title}
        content={result.content}
      />
      <MadeByNote madeBy={result.madeBy} className="text-slate-400" />
      <AIDisclaimer />
    </div>
  );
};

const FabricationErrorAlert: React.FC = () => {
  const { error, isFabricating, canGenerate, t, language, handleGenerate } = useSatire();
  const still = useReducedMotion();
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!error || isFabricating) return;
    alertRef.current?.scrollIntoView?.({ behavior: still ? 'auto' : 'smooth', block: 'nearest' });
  }, [error, isFabricating, still]);

  if (!error || isFabricating) return null;

  const reason = safeErrorText(error, language);
  return (
    <div ref={alertRef} role="alert" className="mb-6 rounded-2xl border border-red-500/50 bg-red-500/10 p-5">
      <p className="flex items-center gap-2 font-display font-bold tracking-wider text-red-300 uppercase">
        <TriangleAlert size={18} aria-hidden="true" /> {t('satire.ui.failed')}
      </p>
      {reason && <p className="mt-2 break-words font-mono text-xs text-[var(--dd-color-ink)]">{reason}</p>}
      <Button variant="secondary" size="sm" className="mt-4" disabled={!canGenerate} onClick={handleGenerate} icon={<RefreshCw size={14} aria-hidden="true" />}>
        {t('satire.ui.retry')}
      </Button>
    </div>
  );
};

const GeneratorCommandBridge: React.FC = () => {
  const { t, result, isFabricating, handleLoadSpecimen, handleCopy, handleExportTxt, handleSave, handleReset } = useSatire();
  useGeneratorRouteCommands({
    t,
    hasResult: Boolean(result),
    isFabricating,
    onLoadSpecimen: handleLoadSpecimen,
    onCopy: () => void handleCopy(),
    onExportTxt: handleExportTxt,
    onSave: () => void handleSave(),
    onReset: handleReset,
  });
  return null;
};

export const SatireGenerator: React.FC = () => {
  const logic = useSatireLogic();
  const hasOutput = Boolean(logic.result || logic.error);
  const subjectLabel = resolveSatireSubjectLabel(logic.subject, logic.t);
  const archetypeLabel = resolveSatireArchetypeLabel(logic.archetype, logic.t);

  return (
    <SatireContext.Provider value={logic}>
      <GeneratorCommandBridge />
      <PageFrame>
        <PageHeader
          title={logic.t('satire.pageTitle')}
          subtitle={logic.t('satire.pageSubtitle')}
          icon={Skull}
        />

        <div className="relative grid min-h-[600px] grid-cols-1 gap-8 lg:grid-cols-2 lg:items-start">
          {logic.isFabricating && <FabricationLog />}

          <div className="min-w-0">
            <ConfigDeck />
          </div>

          <div className={`relative min-w-0 space-y-6 lg:sticky lg:top-6 ${hasOutput ? 'order-first lg:order-none' : ''}`}>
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
            <StudioArchiveShelf
              savedRecords={logic.savedRecords}
              isFabricating={logic.isFabricating}
              onSelectSpecimen={logic.handleSelectSpecimen}
              onReopenSaved={logic.handleReopenSaved}
            />
          </div>
        </div>
      </PageFrame>
    </SatireContext.Provider>
  );
};

export default SatireGenerator;
