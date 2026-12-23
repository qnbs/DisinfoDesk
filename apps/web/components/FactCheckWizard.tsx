import { executionSignal } from '@/services/hybrid/executionAccess';
import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, PageHeader, PageFrame } from './ui/Common';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppSelector } from '../store/hooks';
import { isByRules, reportNotice } from '../utils/evidenceStrength';
import { aiConfigFromSettings, matchingAnalysis } from '../services/aiOrchestrationService';
import type { Language, Theory } from '../types';
import { useMissingKey } from '../hooks/useMissingKey';
import { getStaticTheories } from '../utils/theoryCatalog';
import { useAnalyzeTheoryQuery } from '../store/api/aiApi';
import { dbService } from '../services/dbService';
import { playSound, haptic } from '../utils/microInteractions';
import {
  buildTheoryReportMetadata,
  downloadFactCheckMarkdown,
  downloadFactCheckReport,
  FactCheckReport,
  formatFactCheckMarkdown,
} from '../utils/factCheckReport';
import {
  clearFactCheckDraft,
  loadClaimDraft,
  loadFactCheckDraft,
  saveFactCheckDraft,
} from '../utils/factCheckDraft';
import { toReportReferences } from '@/utils/sourceAttribution';
import { analysisFindings } from '@/utils/analysisFindings';
import { copyShareLink } from '@/services/shareService';
import {
  AnalysisStep,
  ExportStep,
  type FactCheckContextValue,
  InputStep,
  ProgressBar,
  VerdictStep,
  WizardNavigation,
  type WizardStep,
} from './factcheck/FactCheckSteps';
import { ClaimOrigin, OwnClaim, OwnProgress, type Origin, type Step as OwnStep } from './factcheck/OwnClaim';

interface WizardState {
  step: WizardStep;
  theoryId: string | null;
  analysisRequest: { key: string; signal: AbortSignal } | null;
  /** Chosen for this entry only; the setting stays as it is. */
  withoutAI: boolean;
}

const STEPS: WizardStep[] = ['INPUT', 'ANALYSIS', 'VERDICT', 'EXPORT'];

type Request = NonNullable<WizardState['analysisRequest']>;

/** Another entry starts over: no automatic billable request, and the choice to go on without AI was for the previous one. */
const withTheory = (prev: WizardState, theoryId: string): WizardState =>
  prev.theoryId === theoryId ? prev : { ...prev, theoryId, analysisRequest: null, withoutAI: false };

/** Without a key the analysis step explains the choice first and sends nothing. */
const withNextStep = (prev: WizardState, step: WizardStep, request: Request | null): WizardState =>
  step === 'ANALYSIS' && request ? { ...prev, step, analysisRequest: request } : { ...prev, step };

/** How this one entry is analysed, and which key is missing for it. The setting itself stays as it is. */
function useRequestMode(withoutAI: boolean, theory: Theory | null, language: Language) {
  const settings = useAppSelector(state => state.settings.config);
  const missing = useMissingKey('analyzeTheory', {
    id: `${theory?.id ?? ''}_${language}`,
    exists: async () => theory !== null && await matchingAnalysis(theory, language, aiConfigFromSettings(settings)) !== null,
  });
  return withoutAI ? { mode: 'heuristics-only' as const, missingKey: null } : { mode: settings.hybridExecutionMode, missingKey: missing };
}

function useStepLabels(byRules: boolean): Record<WizardStep, string> {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      INPUT: t('factCheck.steps.input'),
      ANALYSIS: t(byRules ? 'factCheck.steps.analysisByRules' : 'factCheck.steps.analysis'),
      VERDICT: t('factCheck.steps.verdict'),
      EXPORT: t('factCheck.steps.export'),
    }),
    [t, byRules],
  );
}

const useWizardLogic = (): FactCheckContextValue => {
  const { language } = useLanguage();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const settings = useAppSelector(state => state.settings.config);
  const theories = useMemo(() => getStaticTheories(language), [language]);

  const initialDraft = useMemo(() => loadFactCheckDraft(), []);

  const [state, setState] = useState<WizardState>(() => ({
    step: 'INPUT',
    theoryId: initialDraft?.theoryId ?? null,
    analysisRequest: null,
    withoutAI: false,
  }));
  const [searchQuery, setSearchQuery] = useState(() => initialDraft?.searchQuery ?? '');
  const [notes, setNotes] = useState(() => initialDraft?.notes ?? '');
  const [draftRestored, setDraftRestored] = useState(() => Boolean(initialDraft));
  const [savedId, setSavedId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const copyResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveFactCheckDraft({ theoryId: state.theoryId, searchQuery, notes });
  }, [state.theoryId, searchQuery, notes]);

  useEffect(() => {
    return () => {
      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current);
      }
    };
  }, []);

  const selectedTheory = useMemo(
    () => (state.theoryId ? theories.find(item => item.id === state.theoryId) ?? null : null),
    [state.theoryId, theories],
  );

  const filteredTheories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return theories.slice(0, 8);
    return theories
      .filter(
        item =>
          item.title.toLowerCase().includes(q) ||
          item.shortDescription.toLowerCase().includes(q) ||
          item.tags.some(tag => tag.toLowerCase().includes(q)),
      )
      .slice(0, 12);
  }, [theories, searchQuery]);

  const { mode, missingKey } = useRequestMode(state.withoutAI, selectedTheory, language);
  const queryArgs = {
    theory: selectedTheory!,
    language,
    provider: settings.aiProvider,
    model: settings.aiModelVersion,
    temp: settings.aiTemperature,
    budget: settings.thinkingBudget,
    ollamaEndpoint: settings.ollamaEndpoint,
    hybridExecutionMode: mode,
  };
  const requestKey = JSON.stringify(queryArgs);
  const analysisTriggered = state.analysisRequest?.key === requestKey && !state.analysisRequest.signal.aborted;
  const queryResult = useAnalyzeTheoryQuery(queryArgs, { skip: !analysisTriggered || !selectedTheory });
  const analysisLoading = Boolean(queryResult.isLoading || queryResult.isFetching);
  const candidateAnalysis =
    analysisTriggered && !queryResult.isFetching && !queryResult.error
      ? queryResult.currentData
      : undefined;
  const analysis =
    candidateAnalysis && selectedTheory && candidateAnalysis.id === selectedTheory.id
      ? candidateAnalysis
      : undefined;
  const analysisError = analysisTriggered ? queryResult.error : undefined;
  const { refetch } = queryResult;

  const updateNotes = useCallback((nextNotes: string) => {
    setNotes(nextNotes);
    setSavedId(null);
    setSaveError(false);
  }, []);

  const currentStepIndex = STEPS.indexOf(state.step);
  const stepLabels = useStepLabels(mode === 'heuristics-only' || isByRules(analysis?.execution));

  const goToStep = useCallback(
    (target: WizardStep) => {
      const targetIdx = STEPS.indexOf(target);
      if (targetIdx >= 0 && targetIdx < currentStepIndex) {
        setState(prev => ({ ...prev, step: target }));
        playSound('click', settings.soundEnabled);
      }
    },
    [currentStepIndex, settings.soundEnabled],
  );

  const goNext = useCallback(() => {
    if (currentStepIndex >= STEPS.length - 1) return;
    const nextStep = STEPS[currentStepIndex + 1];
    const request = selectedTheory && missingKey === null ? { key: requestKey, signal: executionSignal() } : null;
    setState(prev => withNextStep(prev, nextStep, request));
    playSound('click', settings.soundEnabled);
    haptic('light');
  }, [currentStepIndex, selectedTheory, missingKey, requestKey, settings.soundEnabled]);

  const goBack = useCallback(() => {
    if (currentStepIndex <= 0) return;
    setState(prev => ({ ...prev, step: STEPS[currentStepIndex - 1] }));
    playSound('click', settings.soundEnabled);
  }, [currentStepIndex, settings.soundEnabled]);

  const selectTheory = useCallback(
    (id: string) => {
      setState(prev => withTheory(prev, id));
      setSavedId(null);
      setSaveError(false);
      playSound('click', settings.soundEnabled);
      haptic('light');
    },
    [settings.soundEnabled],
  );

  const retryAnalysis = useCallback(() => {
    if (!selectedTheory) return;
    const request = { key: requestKey, signal: executionSignal() };
    setState(prev => ({ ...prev, analysisRequest: request }));
    if (analysisTriggered) void refetch();
  }, [analysisTriggered, refetch, requestKey, selectedTheory]);

  const continueWithoutAI = () => {
    const key = JSON.stringify({ ...queryArgs, hybridExecutionMode: 'heuristics-only' });
    setState(prev => ({ ...prev, withoutAI: true, analysisRequest: { key, signal: executionSignal() } }));
  };

  const canGoNext = useMemo(() => {
    if (state.step === 'INPUT') return Boolean(selectedTheory) && missingKey !== undefined;
    if (state.step === 'ANALYSIS') return Boolean(analysis) && !analysisLoading && !analysisError;
    if (state.step === 'VERDICT') return Boolean(analysis) && !analysisLoading;
    return false;
  }, [state.step, selectedTheory, missingKey, analysis, analysisLoading, analysisError]);

  const buildReport = useCallback((): FactCheckReport | null => {
    if (!analysis || !selectedTheory) return null;
    const metadata = buildTheoryReportMetadata(analysis.origin, notes, analysis.execution);
    const byRules = isByRules(analysis.execution);
    return {
      generatedAt: new Date().toISOString(),
      reportType: 'THEORY',
      id: selectedTheory.id,
      title: selectedTheory.title,
      language,
      summary: analysis.fullDescription,
      findings: analysisFindings(analysis, t, byRules),
      references: toReportReferences(analysis.sources),
      disclaimer: t(reportNotice(byRules)),
      ...(metadata ? { metadata } : {}),
    };
  }, [analysis, selectedTheory, notes, language, t]);

  const handleExportJSON = useCallback(() => {
    const report = buildReport();
    if (!report) return;
    downloadFactCheckReport(report);
    playSound('success', settings.soundEnabled);
  }, [buildReport, settings.soundEnabled]);

  const handleExportMarkdown = useCallback(() => {
    const report = buildReport();
    if (!report) return;
    downloadFactCheckMarkdown(report);
    playSound('success', settings.soundEnabled);
  }, [buildReport, settings.soundEnabled]);

  const handleCopySummary = useCallback(async () => {
    const report = buildReport();
    if (!report) return;
    const ok = await copyShareLink(formatFactCheckMarkdown(report));
    if (ok) {
      setCopiedSummary(true);
      playSound('success', settings.soundEnabled);
      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current);
      }
      copyResetTimerRef.current = window.setTimeout(() => setCopiedSummary(false), 2500);
    }
  }, [buildReport, settings.soundEnabled]);

  const handleSaveAnalysis = useCallback(async () => {
    if (!analysis || !selectedTheory || savedId || isSaving) return;
    setIsSaving(true);
    setSaveError(false);
    try {
      const id = `fc_${selectedTheory.id}_${Date.now()}`;
      const trimmedNotes = notes.trim();
      const { execution, ...detail } = analysis;
      await dbService.saveAnalysis({
        id,
        title: selectedTheory.title,
        timestamp: Date.now(),
        data: detail,
        execution,
        language,
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      });
      setSavedId(id);
      clearFactCheckDraft();
      setDraftRestored(false);
      playSound('success', settings.soundEnabled);
    } catch {
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  }, [analysis, selectedTheory, notes, savedId, isSaving, language, settings.soundEnabled]);

  const handleReset = useCallback(() => {
    clearFactCheckDraft();
    setState({ step: 'INPUT', theoryId: null, analysisRequest: null, withoutAI: false });
    setSavedId(null);
    setSaveError(false);
    setCopiedSummary(false);
    setSearchQuery('');
    setNotes('');
    setDraftRestored(false);
  }, []);

  const dismissDraftBanner = useCallback(() => setDraftRestored(false), []);

  return {
    step: state.step,
    theoryId: state.theoryId,
    selectedTheory,
    filteredTheories,
    analysis,
    analysisLoading,
    analysisError,
    missingKey,
    continueWithoutAI,
    steps: STEPS,
    currentStepIndex,
    stepLabels,
    canGoNext,
    savedId,
    isSaving,
    saveError,
    copiedSummary,
    draftRestored,
    searchQuery,
    notes,
    provider: settings.aiProvider,
    language,
    setSearchQuery,
    setNotes: updateNotes,
    selectTheory,
    goToStep,
    goNext,
    goBack,
    retryAnalysis,
    handleExportJSON,
    handleExportMarkdown,
    handleCopySummary,
    handleSaveAnalysis,
    handleReset,
    dismissDraftBanner,
    navigate,
  };
};

const ArchiveSteps: React.FC<{ wizard: FactCheckContextValue }> = ({ wizard }) => (
  <>
    {wizard.step === 'INPUT' && <InputStep wizard={wizard} />}
    {wizard.step === 'ANALYSIS' && <div tabIndex={-1} data-focus-home className="outline-none"><AnalysisStep wizard={wizard} /></div>}
    {wizard.step === 'VERDICT' && <VerdictStep wizard={wizard} />}
    {wizard.step === 'EXPORT' && <ExportStep wizard={wizard} />}
    <WizardNavigation wizard={wizard} />
  </>
);

export const FactCheckWizard: React.FC = () => {
  const wizard = useWizardLogic();
  const { t } = useTranslation();
  const [origin, setOrigin] = useState<Origin>(() => (loadClaimDraft() ? 'own' : 'archive'));
  const [ownStep, setOwnStep] = useState<OwnStep>('text');
  const own = origin === 'own';
  const atStart = own ? ownStep === 'text' : wizard.step === 'INPUT';

  return (
    <PageFrame>
      <PageHeader
        icon={ShieldCheck}
        title={t('factCheck.headerTitle')}
        subtitle={t('factCheck.headerSubtitle')}
      />

      <Card variant="elevated" className="p-6 md:p-8 max-w-3xl mx-auto">
        {own ? <OwnProgress step={ownStep} /> : <ProgressBar wizard={wizard} />}
        {/* Stays mounted while switching, so that the keyboard focus stays on the choice. */}
        {atStart && <ClaimOrigin value={origin} onChange={setOrigin} />}
        {own ? <OwnClaim step={ownStep} onStep={setOwnStep} /> : <ArchiveSteps wizard={wizard} />}
      </Card>
    </PageFrame>
  );
};
