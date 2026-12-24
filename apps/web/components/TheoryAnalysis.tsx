import React from 'react';
import { Download, RefreshCw, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { useSettings } from '../contexts/SettingsContext';
import type { StoredResult } from '../services/aiOrchestrationService';
import type { AIProvider, Language, Theory, TheoryDetail } from '../types';
import { analysisFindings } from '../utils/analysisFindings';
import { buildTheoryReportMetadata, downloadFactCheckReport } from '../utils/factCheckReport';
import { toReportReferences } from '../utils/sourceAttribution';
import { EvidenceParts } from './EvidenceParts';
import { EvidenceSummary } from './EvidenceSummary';
import { AIDisclaimer, Button } from './ui/Common';
import { GenerationHUD } from './ui/GenerationHUD';
import { useTheoryAnalysis } from './useTheoryAnalysis';
import { NoKeyNotice } from './ui/NoKeyNotice';
import { isByRules } from '../utils/evidenceStrength';

import { planForTask } from '../services/hybrid/executionAccess';
import { resolveExecutionPlan } from '../services/hybrid/executionPlan';
import type { HybridExecutionMode } from '../services/hybrid/types';

/** Where the text goes. Every provider must be listed; a missing one would pass for a model on the device. */
const DESTINATIONS: Readonly<Record<AIProvider, { text: string; provider?: string }>> = {
  gemini: { text: 'sends', provider: 'Google' },
  xai: { text: 'sends', provider: 'xAI' },
  anthropic: { text: 'sends', provider: 'Anthropic' },
  openrouter: { text: 'openrouter' },
  ollama: { text: 'ollama' },
  chrome: { text: 'onDevice' },
};

/** Said before the button, because afterwards it is too late. */
export const Destination: React.FC<{
  provider: AIProvider;
  hybridExecutionMode?: HybridExecutionMode;
  ollamaEndpoint?: string;
}> = ({ provider, hybridExecutionMode = 'selected-provider', ollamaEndpoint }) => {
  const { t } = useTranslation();
  const plan = resolveExecutionPlan({
    mode: hybridExecutionMode,
    taskId: 'analyzeTheory',
    provider,
    hasHeuristic: true,
    endpoint: ollamaEndpoint,
  });
  if (plan.primary === 'abstain') {
    return <p className="text-sm text-slate-400">{t('services.routing.policyUnavailable')}</p>;
  }
  if (plan.primary === 'heuristic') {
    return <p className="text-sm text-slate-400">{t('detail.analysis.onDevice')}</p>;
  }
  const { text, provider: name } = DESTINATIONS[provider];
  return <p className="text-sm text-slate-400">{t(`detail.analysis.${text}`, { provider: name })}</p>;
};

const Text: React.FC<{ title: string; text: string; language: Language }> = ({ title, text, language }) => {
  if (!text || text === '-') return null;
  return (
    <div>
      <h3 className="mb-2 font-semibold text-white">{title}</h3>
      <p lang={language} className="max-w-prose whitespace-pre-wrap leading-relaxed text-slate-300">{text}</p>
    </div>
  );
};

const Sources: React.FC<{ detail: TheoryDetail }> = ({ detail: { sources } }) => {
  const { t } = useTranslation();
  if (sources.length === 0) return null;
  return (
    <div>
      <h3 className="mb-2 font-semibold text-white">{t('detail.sources')}</h3>
      <ul className="space-y-2">
        {sources.map(({ title, url, provenance }) => (
          <li key={`${title}${url ?? ''}`} className="text-sm">
            {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="text-accent-cyan underline">{title}</a> : <span className="text-slate-200">{title}</span>}
            <span className="block text-slate-400">{t(`detail.provenance.${provenance ?? 'SUGGESTED'}`)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

/** An entry that is no longer in the catalog has no category. */
type ReportedEntry = Pick<Theory, 'id' | 'title'> & Partial<Pick<Theory, 'category'>>;

const report = (theory: ReportedEntry, { detail, language, execution, notes }: StoredResult, t: (key: string) => string) =>
  downloadFactCheckReport({
    generatedAt: new Date().toISOString(),
    reportType: 'THEORY',
    id: theory.id,
    title: theory.title,
    language,
    summary: detail.fullDescription,
    findings: analysisFindings(detail, t, isByRules(execution)),
    references: toReportReferences(detail.sources),
    disclaimer: t(isByRules(execution)
      ? 'detail.deterministicReportDisclaimer' : 'detail.reportDisclaimer'),
    metadata: { ...(theory.category && { category: theory.category }), ...buildTheoryReportMetadata(detail.origin, notes, execution) },
  });

interface ResultProps {
  theory: ReportedEntry;
  result: StoredResult;
  historical: boolean;
  /** No new one can replace it. */
  isFinal?: boolean;
}

/** What limits a stored analysis: its age, its unknown origin or its language. */
const Limits: React.FC<Omit<ResultProps, 'theory'>> = ({ result: { detail, language, execution }, historical, isFinal }) => {
  const { t } = useTranslation();
  const isForeign = useLanguage().language !== language;
  return (
    <>
      {historical && <p className="text-sm text-amber-200">{t('detail.analysis.historical')}</p>}
      {!execution && !detail.origin && <p className="text-sm text-slate-400">{t('detail.analysis.legacy')}</p>}
      {isForeign && !isFinal && <p className="text-sm text-amber-200">{t('detail.analysis.otherLanguage')}</p>}
    </>
  );
};

export const AnalysisResult: React.FC<ResultProps> = ({ theory, result, historical, isFinal }) => {
  const { detail, language, execution } = result;
  const { t } = useTranslation();
  const isDeterministic = isByRules(execution);
  return (
    <div className="space-y-6">
      <Limits result={result} historical={historical} isFinal={isFinal} />
      <EvidenceSummary detail={detail} language={language} deterministic={isDeterministic} />
      <Text title={t('detail.description')} text={detail.fullDescription} language={language} />
      <Text title={t('detail.origin')} text={detail.originStory} language={language} />
      <EvidenceParts detail={detail} language={language} />
      <Sources detail={detail} />
      <Button variant="ghost" size="sm" onClick={() => report(theory, result, t)} icon={<Download size={16} />}>{t('detail.report')}</Button>
      {!isDeterministic && <AIDisclaimer />}
    </div>
  );
};

const actionLabel = (isRunning: boolean, hasResult: boolean): string => {
  if (isRunning) return 'detail.analysis.running';
  return hasResult ? 'detail.analysis.refresh' : 'detail.analysis.create';
};

/** The button for a request, or the choice that comes first when a key is missing. */
const Start: React.FC<{ analysis: ReturnType<typeof useTheoryAnalysis> }> = ({ analysis: { result, isRunning, missingKey, mode, create, createWithoutAI } }) => {
  const { t } = useTranslation();
  const { settings } = useSettings();
  const isBusy = isRunning || missingKey === undefined;
  const searches = settings.aiProvider === 'gemini'
    && planForTask('analyzeTheory', { provider: 'gemini', hybridExecutionMode: mode }).primary === 'provider';
  if (missingKey && !isRunning) return <NoKeyNotice provider={missingKey} onWithoutAI={createWithoutAI} />;
  return (
    <>
      <Destination
        provider={settings.aiProvider}
        hybridExecutionMode={mode}
        ollamaEndpoint={settings.ollamaEndpoint}
      />
      {searches && <p className="text-sm text-slate-400">{t('detail.analysis.searchNote')}</p>}
      {/* Stays in place and can be focused while it is busy, so that the keyboard does not lose its place. */}
      <Button variant={result ? 'secondary' : 'primary'} onClick={isBusy ? undefined : create} aria-disabled={isBusy} aria-busy={isRunning} icon={result ? <RefreshCw size={16} /> : <Sparkles size={16} />}>
        {t(actionLabel(isRunning, result !== null))}
      </Button>
    </>
  );
};

/** The analysis of an AI model: an offer, a running request, a failure or a result. */
export const TheoryAnalysis: React.FC<{ theory: Theory }> = ({ theory }) => {
  const { t } = useTranslation();
  const analysis = useTheoryAnalysis(theory);
  const { result, isHistorical, isRunning, error } = analysis;

  return (
    <section aria-labelledby="analysis" tabIndex={-1} data-focus-home className="outline-none space-y-5 rounded-xl border border-slate-800 bg-slate-900/40 p-5 md:p-6">
      <h2 id="analysis" className="text-lg font-semibold text-white">{t('detail.analysis.title')}</h2>
      {error && <p role="alert" className="rounded-lg border border-amber-700 p-3 text-sm text-amber-200">{error}</p>}
      {result && <AnalysisResult theory={theory} result={result} historical={isHistorical} />}
      {isRunning && <GenerationHUD mode="ANALYSIS" isVisible className="w-full" />}
      <div className="space-y-3">
        {!result && !isRunning && <p className="max-w-prose text-slate-300">{t('detail.analysis.offer')}</p>}
        <Start analysis={analysis} />
      </div>
    </section>
  );
};
