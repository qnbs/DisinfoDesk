import React from 'react';
import {
  Search, ArrowRight, ArrowLeft, CheckCircle2, Download, AlertTriangle,
  FileText, Brain, ClipboardList, BarChart3, Award, ExternalLink,
  ChevronRight, RotateCcw, Settings, Copy, Check, X, BookOpen,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AnalysisExecution, Language, Theory, TheoryDetail } from '../../types';
import { Button, Card, Badge, AIDisclaimer } from '../ui/Common';
import { EvidenceParts } from '../EvidenceParts';
import { EvidenceSummary } from '../EvidenceSummary';
import { isByRules } from '../../utils/evidenceStrength';
import { NoKeyNotice } from '../ui/NoKeyNotice';
import { namedProviderError } from '@/utils/providerErrors';
import { isSafeHttpUrl } from '@/utils/factCheckReport';
import { MAX_DRAFT_NOTES_LENGTH, MAX_DRAFT_SEARCH_LENGTH } from '@/utils/factCheckDraft';
import { PROVIDER_NAMES } from '@/config/providerNames';
import type { AIProvider } from '../../types';

export type WizardStep = 'INPUT' | 'ANALYSIS' | 'VERDICT' | 'EXPORT';
type WizardAnalysis = TheoryDetail & { execution?: AnalysisExecution };

export interface FactCheckContextValue {
  step: WizardStep;
  theoryId: string | null;
  selectedTheory: Theory | null;
  filteredTheories: Theory[];
  analysis: WizardAnalysis | undefined;
  analysisLoading: boolean;
  analysisError: unknown;
  /** The provider that needs a key before anything can be sent, or null. Undefined until that is known. */
  missingKey: AIProvider | null | undefined;
  continueWithoutAI: () => void;
  steps: WizardStep[];
  currentStepIndex: number;
  stepLabels: Record<WizardStep, string>;
  canGoNext: boolean;
  savedId: string | null;
  isSaving: boolean;
  saveError: boolean;
  copiedSummary: boolean;
  draftRestored: boolean;
  searchQuery: string;
  notes: string;
  provider: AIProvider;
  language: Language;
  setSearchQuery: (q: string) => void;
  setNotes: (notes: string) => void;
  selectTheory: (id: string) => void;
  goToStep: (step: WizardStep) => void;
  goNext: () => void;
  goBack: () => void;
  retryAnalysis: () => void;
  handleExportJSON: () => void;
  handleExportMarkdown: () => void;
  handleCopySummary: () => Promise<void>;
  handleSaveAnalysis: () => Promise<void>;
  handleReset: () => void;
  dismissDraftBanner: () => void;
  navigate: (to: string) => void;
}

const stepIcon = (idx: number, isComplete: boolean) => {
  if (isComplete) return <CheckCircle2 size={18} aria-hidden="true" />;
  if (idx === 0) return <Search size={16} aria-hidden="true" />;
  if (idx === 1) return <Brain size={16} aria-hidden="true" />;
  if (idx === 2) return <Award size={16} aria-hidden="true" />;
  return <Download size={16} aria-hidden="true" />;
};

export const ProgressBar: React.FC<{ wizard: FactCheckContextValue }> = ({ wizard }) => {
  const { steps, currentStepIndex, stepLabels, goToStep } = wizard;
  const { t } = useTranslation();
  const progressValue = Math.round(((currentStepIndex + 1) / steps.length) * 100);

  return (
    <nav aria-label={t('factCheck.steps.ariaLabel')} className="mb-8">
      <div className="md:hidden">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-mono text-accent-cyan uppercase tracking-widest">
            {stepLabels[steps[currentStepIndex]]}
          </span>
          <span className="text-[10px] font-mono text-slate-400">
            {currentStepIndex + 1}/{steps.length}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={progressValue}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={t('factCheck.steps.ariaLabel')}
          className="h-1 bg-slate-800 rounded-full overflow-hidden"
        >
          <div
            className="h-full bg-gradient-to-r from-accent-cyan to-accent-purple rounded-full transition-all duration-500"
            style={{ width: `${progressValue}%` }}
          />
        </div>
      </div>

      <ol className="hidden md:flex items-center justify-between relative">
        <li aria-hidden="true" className="absolute top-5 left-8 right-8 h-px bg-slate-800 list-none" />
        <li
          aria-hidden="true"
          className="absolute top-5 left-8 h-px bg-gradient-to-r from-accent-cyan to-accent-purple transition-all duration-700 list-none"
          style={{ width: `${Math.max(0, (currentStepIndex / (steps.length - 1)) * (100 - 8))}%` }}
        />

        {steps.map((step, idx) => {
          const isActive = idx === currentStepIndex;
          const isComplete = idx < currentStepIndex;
          const circleClass = isComplete
            ? 'bg-accent-cyan/20 border-accent-cyan text-accent-cyan'
            : isActive
              ? 'bg-accent-purple/20 border-accent-purple text-white shadow-[0_0_20px_rgba(139,92,246,0.3)]'
              : 'bg-slate-900 border-slate-700 text-slate-400';
          const labelClass = isActive
            ? 'text-white font-bold'
            : isComplete
              ? 'text-accent-cyan'
              : 'text-slate-400';

          return (
            <li key={step} className="relative z-10 list-none">
              <button
                type="button"
                disabled={!isComplete}
                onClick={() => isComplete && goToStep(step)}
                aria-current={isActive ? 'step' : undefined}
                className="flex flex-col items-center gap-2 disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan rounded-lg px-1"
              >
                <span className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${circleClass}`}>
                  {stepIcon(idx, isComplete)}
                </span>
                <span className={`text-[10px] font-mono uppercase tracking-widest ${labelClass}`}>
                  {stepLabels[step]}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

const DraftRestoredBanner: React.FC<{ onClear: () => void; onDismiss: () => void }> = ({ onClear, onDismiss }) => {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent-cyan/30 bg-accent-cyan/10 px-4 py-2.5 text-xs text-slate-200"
    >
      <span className="font-mono">{t('factCheck.draft.restored')}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onClear}
          className="text-accent-cyan hover:underline font-mono uppercase text-[11px]"
        >
          {t('factCheck.draft.clear')}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t('common.close')}
          className="p-1 text-slate-400 hover:text-white"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

const TheorySelectionGrid: React.FC<{
  theories: Theory[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClearSearch: () => void;
}> = ({ theories, selectedId, onSelect, onClearSearch }) => {
  const { t } = useTranslation();
  if (theories.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-center space-y-3">
        <p className="text-sm text-slate-300 font-mono">{t('factCheck.input.noMatches')}</p>
        <Button variant="ghost" size="sm" onClick={onClearSearch}>
          {t('factCheck.input.clearSearch')}
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-800">
      {theories.map(theory => {
        const isSelected = selectedId === theory.id;
        return (
          <button
            key={theory.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(theory.id)}
            className={`text-left p-4 rounded-xl border transition-all group relative overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
              isSelected
                ? 'bg-accent-cyan/10 border-accent-cyan ring-1 ring-accent-cyan/30 shadow-[0_0_20px_rgba(6,182,212,0.1)]'
                : 'bg-slate-900/50 border-slate-800 hover:border-slate-600 hover:bg-slate-900'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-lg flex-shrink-0 ${isSelected ? 'bg-accent-cyan/20 text-accent-cyan' : 'bg-slate-800 text-slate-400'}`}>
                <FileText size={14} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-white truncate mb-1">{theory.title}</div>
                <div className="text-[10px] text-slate-400 font-mono line-clamp-2">{theory.shortDescription}</div>
                <div className="flex gap-1 mt-2 flex-wrap">
                  {theory.tags.slice(0, 3).map(tag => (
                    <Badge key={tag} label={tag} className="text-[8px] py-0 px-1.5" />
                  ))}
                </div>
              </div>
              {isSelected && (
                <CheckCircle2 size={16} aria-hidden="true" className="text-accent-cyan flex-shrink-0 mt-0.5" />
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export const InputStep: React.FC<{ wizard: FactCheckContextValue }> = ({ wizard }) => {
  const {
    filteredTheories, searchQuery, setSearchQuery, notes, setNotes,
    selectTheory, theoryId, draftRestored, handleReset, dismissDraftBanner, provider,
  } = wizard;
  const { t } = useTranslation();

  const providerLabel = PROVIDER_NAMES[provider] ?? provider;

  return (
    <div className="animate-fade-in space-y-5">
      <div className="text-center mb-4">
        <h2 className="text-xl font-black text-white uppercase tracking-tight mb-2">
          {t('factCheck.input.title')}
        </h2>
        <p className="text-sm text-slate-400 font-mono">{t('factCheck.input.description')}</p>
      </div>

      {draftRestored && <DraftRestoredBanner onClear={handleReset} onDismiss={dismissDraftBanner} />}

      <div className="relative">
        <Search size={16} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          maxLength={MAX_DRAFT_SEARCH_LENGTH}
          onChange={e => setSearchQuery(e.target.value)}
          aria-label={t('factCheck.input.searchLabel')}
          placeholder={t('factCheck.input.searchPlaceholder')}
          className="w-full bg-slate-900/70 border border-slate-700 rounded-xl py-3 pl-11 pr-10 text-sm text-white placeholder-slate-400 outline-none focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan/30 transition-all font-mono"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label={t('factCheck.input.clearSearch')}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <TheorySelectionGrid
        theories={filteredTheories}
        selectedId={theoryId}
        onSelect={selectTheory}
        onClearSearch={() => setSearchQuery('')}
      />

      <div className="space-y-2 pt-2 border-t border-slate-800/60">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="factcheck-notes" className="block text-[11px] font-mono uppercase tracking-wider text-slate-300">
            {t('factCheck.input.notesLabel')}
          </label>
          <span className="text-[10px] font-mono text-slate-400">
            {notes.length}/{MAX_DRAFT_NOTES_LENGTH}
          </span>
        </div>
        <textarea
          id="factcheck-notes"
          rows={2}
          maxLength={MAX_DRAFT_NOTES_LENGTH}
          value={notes}
          onChange={e => setNotes(e.target.value.slice(0, MAX_DRAFT_NOTES_LENGTH))}
          placeholder={t('factCheck.input.notesPlaceholder')}
          className="w-full bg-slate-900/70 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 outline-none focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan/30 transition-all font-mono"
        />
        <p className="text-[11px] text-slate-400 font-mono">
          {t('factCheck.input.providerNotice', { provider: providerLabel })}
        </p>
      </div>
    </div>
  );
};

const extractErrorMessage = (error: unknown): string | undefined => {
  if (typeof error !== 'object' || error === null) return undefined;
  if (!('message' in error)) return undefined;
  return String((error as { message?: unknown }).message ?? '');
};

const AnalysisLoadingState: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-fade-in flex flex-col items-center justify-center py-16 gap-6"
    >
      <div className="relative">
        <div className="w-20 h-20 border-2 border-slate-800 rounded-full" />
        <div className="absolute inset-0 border-t-2 border-accent-cyan rounded-full animate-spin motion-reduce:animate-none" />
        <div className="absolute inset-2 border-t border-accent-purple/50 rounded-full animate-spin-reverse motion-reduce:animate-none" />
        <Brain size={24} aria-hidden="true" className="absolute inset-0 m-auto text-accent-cyan animate-pulse motion-reduce:animate-none" />
      </div>
      <div className="text-center">
        <div className="text-sm font-bold text-white uppercase tracking-widest mb-2">
          {t('factCheck.analysis.running')}
        </div>
        <div className="text-[10px] text-slate-400 font-mono">
          {t('factCheck.analysis.searchingSources')}
        </div>
      </div>
      <div className="flex gap-2" aria-hidden="true">
        {[0, 1, 2, 3, 4].map(i => (
          <div key={i} className="h-1.5 w-8 rounded-full shimmer-loading motion-reduce:animate-none" style={{ animationDelay: `${i * 150}ms` }} />
        ))}
      </div>
    </div>
  );
};

const AnalysisErrorState: React.FC<{
  error: unknown;
  language: Language;
  theoryId?: string;
  onRetry: () => void;
  onNavigate: (to: string) => void;
}> = ({ error, language, theoryId, onRetry, onNavigate }) => {
  const { t } = useTranslation();
  const detailText = namedProviderError(extractErrorMessage(error), language) ?? t('factCheck.analysis.unknownCause');

  return (
    <div role="alert" className="animate-fade-in flex flex-col items-center justify-center py-12 gap-4 text-center">
      <AlertTriangle size={48} aria-hidden="true" className="text-red-400" />
      <div className="text-sm font-bold text-red-400 uppercase">{t('factCheck.analysis.failed')}</div>
      <p className="text-xs text-slate-300 font-mono max-w-md">{detailText}</p>
      <div className="flex flex-wrap justify-center gap-2 pt-2">
        <Button variant="primary" size="sm" onClick={onRetry} icon={<RotateCcw size={14} />}>
          {t('factCheck.analysis.retry')}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onNavigate('/settings')} icon={<Settings size={14} />}>
          {t('factCheck.analysis.openSettings')}
        </Button>
        {theoryId && (
          <Button variant="ghost" size="sm" onClick={() => onNavigate(`/archive/${theoryId}`)} icon={<BookOpen size={14} />}>
            {t('factCheck.analysis.openArchive')}
          </Button>
        )}
      </div>
    </div>
  );
};

const AnalysisResultView: React.FC<{ analysis: WizardAnalysis; theory: Theory | null }> = ({ analysis, theory }) => {
  const { t } = useTranslation();
  const summaryText = analysis.fullDescription;
  const findings = [analysis.originStory].filter(Boolean);

  return (
    <div className="animate-fade-in space-y-6">
      <div className="text-center mb-4">
        <Badge label={theory?.category ?? ''} className="mb-2" />
        <h2 className="text-lg font-black text-white uppercase tracking-tight">{theory?.title}</h2>
      </div>

      {summaryText && (
        <Card variant="glass" className="p-5">
          <h3 className="text-[10px] font-mono text-accent-cyan uppercase tracking-widest mb-3 flex items-center gap-2">
            <ClipboardList size={12} aria-hidden="true" /> {t('factCheck.analysis.summary')}
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed">{summaryText}</p>
        </Card>
      )}

      {findings.length > 0 && (
        <Card variant="glass" className="p-5">
          <h3 className="text-[10px] font-mono text-accent-cyan uppercase tracking-widest mb-3 flex items-center gap-2">
            <BarChart3 size={12} aria-hidden="true" /> {t('factCheck.analysis.findings')}
          </h3>
          <ul className="space-y-3">
            {findings.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm text-slate-300">
                <ChevronRight size={14} aria-hidden="true" className="text-accent-purple flex-shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {isByRules(analysis.execution)
        ? <p className="text-xs text-slate-300">{t('detail.analysis.deterministic')}</p>
        : <AIDisclaimer />}
    </div>
  );
};

export const AnalysisStep: React.FC<{ wizard: FactCheckContextValue }> = ({ wizard }) => {
  const { t } = useTranslation();
  const { analysis, analysisLoading, analysisError, selectedTheory, language, retryAnalysis, navigate, missingKey, continueWithoutAI } = wizard;

  if (analysisLoading) return <AnalysisLoadingState />;
  if (missingKey && !analysis) return <NoKeyNotice provider={missingKey} onWithoutAI={continueWithoutAI} />;
  if (analysisError) {
    return (
      <AnalysisErrorState
        error={analysisError}
        language={language}
        theoryId={selectedTheory?.id}
        onRetry={retryAnalysis}
        onNavigate={navigate}
      />
    );
  }
  if (!analysis) return <Button onClick={retryAnalysis}>{t('factCheck.analysis.retry')}</Button>;

  return <AnalysisResultView analysis={analysis} theory={selectedTheory} />;
};

export const VerdictStep: React.FC<{ wizard: FactCheckContextValue }> = ({ wizard }) => {
  const { analysis, selectedTheory } = wizard;
  const { t } = useTranslation();
  if (!analysis) return null;

  const sources = analysis.sources ?? [];
  const deterministic = isByRules(analysis.execution);

  return (
    <div className="animate-fade-in space-y-6">
      <div className="text-center">
        <div className="inline-flex items-center gap-3 px-6 py-4 rounded-2xl border-2 text-accent-cyan border-accent-cyan/30 bg-accent-cyan/10 mb-4">
          <Award size={28} aria-hidden="true" />
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-slate-300">
              {t(deterministic ? 'factCheck.verdict.labelByRules' : 'factCheck.verdict.label')}
            </div>
            <div className="text-xl font-black uppercase tracking-wider">
              {t('factCheck.verdict.complete')}
            </div>
          </div>
        </div>
        <h3 className="text-sm text-slate-300 font-mono">{selectedTheory?.title}</h3>
      </div>

      <EvidenceSummary detail={analysis} deterministic={deterministic} />
      <EvidenceParts detail={analysis} />

      {sources.length > 0 && (
        <Card variant="glass" className="p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-[10px] font-mono text-accent-cyan uppercase tracking-widest flex items-center gap-2">
              <ExternalLink size={12} aria-hidden="true" /> {t('factCheck.verdict.sources')}
            </h3>
            <span className="text-[10px] font-mono text-slate-400">
              {t('factCheck.verdict.sourceCount', { count: sources.length })}
            </span>
          </div>
          <ol className="space-y-2.5">
            {sources.map((src, idx) => (
              <li key={`${src.title}-${idx}`} className="flex flex-wrap items-start gap-x-2 text-xs">
                <span className="text-slate-400 font-mono">[{idx + 1}]</span>
                {isSafeHttpUrl(src.url) ? (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent-cyan hover:underline break-words"
                  >
                    {src.title}
                  </a>
                ) : (
                  <span className="text-slate-300 break-words">
                    {src.title}{' '}
                    <span className="text-slate-400 font-mono">({t('factCheck.verdict.noSafeUrl')})</span>
                  </span>
                )}
                <span className="basis-full pl-6 text-slate-400 font-mono break-words">
                  ({t(`detail.provenance.${src.provenance ?? 'SUGGESTED'}`)})
                </span>
              </li>
            ))}
          </ol>
        </Card>
      )}

      {!deterministic && <AIDisclaimer />}
    </div>
  );
};

export const ExportStep: React.FC<{ wizard: FactCheckContextValue }> = ({ wizard }) => {
  const {
    handleExportJSON, handleExportMarkdown, handleCopySummary, handleSaveAnalysis,
    handleReset, goBack, savedId, isSaving, saveError, copiedSummary, selectedTheory, analysis, navigate,
  } = wizard;
  const { t } = useTranslation();
  const canExport = Boolean(analysis && selectedTheory && analysis.id === selectedTheory.id);

  return (
    <div className="animate-fade-in space-y-6">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-500/10 border border-green-500/30 mb-4">
          <CheckCircle2 size={32} aria-hidden="true" className="text-green-400" />
        </div>
        <h2 className="text-xl font-black text-white uppercase tracking-tight mb-2">
          {t('factCheck.export.complete')}
        </h2>
        <p className="text-sm text-slate-400 font-mono">{selectedTheory?.title}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={handleExportJSON}
          disabled={!canExport}
          className="p-5 rounded-xl border border-slate-700 bg-slate-900/50 hover:border-accent-cyan hover:bg-accent-cyan/5 transition-all group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download size={22} aria-hidden="true" className="text-accent-cyan mb-3 group-hover:scale-110 transition-transform" />
          <div className="text-sm font-bold text-white mb-1">{t('factCheck.export.jsonTitle')}</div>
          <div className="text-[11px] text-slate-400 font-mono">{t('factCheck.export.jsonDescription')}</div>
        </button>

        <button
          type="button"
          onClick={handleExportMarkdown}
          disabled={!canExport}
          className="p-5 rounded-xl border border-slate-700 bg-slate-900/50 hover:border-accent-cyan hover:bg-accent-cyan/5 transition-all group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FileText size={22} aria-hidden="true" className="text-accent-cyan mb-3 group-hover:scale-110 transition-transform" />
          <div className="text-sm font-bold text-white mb-1">{t('factCheck.export.markdownTitle')}</div>
          <div className="text-[11px] text-slate-400 font-mono">{t('factCheck.export.markdownDescription')}</div>
        </button>

        <button
          type="button"
          onClick={() => void handleCopySummary()}
          disabled={!canExport}
          className="p-5 rounded-xl border border-slate-700 bg-slate-900/50 hover:border-accent-cyan hover:bg-accent-cyan/5 transition-all group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {copiedSummary ? (
            <Check size={22} aria-hidden="true" className="text-green-400 mb-3" />
          ) : (
            <Copy size={22} aria-hidden="true" className="text-accent-cyan mb-3 group-hover:scale-110 transition-transform" />
          )}
          <div className="text-sm font-bold text-white mb-1">
            {copiedSummary ? t('factCheck.export.copied') : t('factCheck.export.copyTitle')}
          </div>
          <div className="text-[11px] text-slate-400 font-mono">{t('factCheck.export.copyDescription')}</div>
        </button>

        <button
          type="button"
          onClick={() => void handleSaveAnalysis()}
          disabled={!canExport || !!savedId || isSaving}
          className={`p-5 rounded-xl border transition-all group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
            savedId
              ? 'border-green-500/30 bg-green-500/5 cursor-default'
              : 'border-slate-700 bg-slate-900/50 hover:border-accent-purple hover:bg-accent-purple/5 disabled:opacity-60 disabled:cursor-not-allowed'
          }`}
        >
          {savedId ? (
            <CheckCircle2 size={22} aria-hidden="true" className="text-green-400 mb-3" />
          ) : (
            <FileText size={22} aria-hidden="true" className="text-accent-purple mb-3 group-hover:scale-110 transition-transform" />
          )}
          <div className="text-sm font-bold text-white mb-1">
            {savedId
              ? t('factCheck.export.saved')
              : isSaving
                ? t('factCheck.export.saving')
                : t('factCheck.export.saveToAnalyses')}
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            {saveError ? t('factCheck.export.saveFailed') : t('factCheck.export.vaultHint')}
          </div>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-800/50">
        <Button variant="ghost" onClick={goBack} icon={<ArrowLeft size={16} />} className="sm:flex-1">
          {t('factCheck.export.backToVerdict')}
        </Button>
        <Button variant="ghost" onClick={handleReset} className="sm:flex-1">
          {t('factCheck.export.newCheck')}
        </Button>
        <Button variant="primary" onClick={() => navigate('/analyses')} className="sm:flex-1" icon={<ArrowRight size={16} />}>
          {t('factCheck.export.myAnalyses')}
        </Button>
      </div>
    </div>
  );
};

export const WizardNavigation: React.FC<{ wizard: FactCheckContextValue }> = ({ wizard }) => {
  const { goBack, goNext, canGoNext, currentStepIndex, steps, step } = wizard;
  const { t } = useTranslation();

  if (step === 'EXPORT') return null;

  return (
    <div className="flex justify-between items-center pt-6 border-t border-slate-800/50 mt-8">
      <Button
        variant="ghost"
        onClick={goBack}
        disabled={currentStepIndex === 0}
        icon={<ArrowLeft size={16} />}
        className="text-xs"
      >
        {t('common.back')}
      </Button>
      <div className="text-[10px] font-mono text-slate-400">
        {currentStepIndex + 1} / {steps.length}
      </div>
      <Button
        variant="primary"
        onClick={goNext}
        disabled={!canGoNext}
        icon={<ArrowRight size={16} />}
        className="text-xs shadow-neon-cyan"
      >
        {t('factCheck.nav.next')}
      </Button>
    </div>
  );
};
