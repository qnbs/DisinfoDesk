import React from 'react';
import { Download, RefreshCw, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { useSettings } from '../contexts/SettingsContext';
import type { AIProvider, Language, Theory, TheoryDetail } from '../types';
import { analysisFindings } from '../utils/analysisFindings';
import { downloadFactCheckReport } from '../utils/factCheckReport';
import { toReportReferences } from '../utils/sourceAttribution';
import { EvidenceParts } from './EvidenceParts';
import { EvidenceSummary } from './EvidenceSummary';
import { AIDisclaimer, Button } from './ui/Common';
import { GenerationHUD } from './ui/GenerationHUD';
import { useTheoryAnalysis } from './useTheoryAnalysis';

const PROVIDER_NAMES: Partial<Record<AIProvider, string>> = { gemini: 'Google', xai: 'xAI', anthropic: 'Anthropic' };

/** Said before the button, because afterwards it is too late. */
const Destination: React.FC<{ provider: AIProvider }> = ({ provider }) => {
  const { t } = useTranslation();
  const name = PROVIDER_NAMES[provider];
  if (name) return <p className="text-sm text-slate-400">{t('detail.analysis.sends', { provider: name })}</p>;
  return <p className="text-sm text-slate-400">{t(provider === 'ollama' ? 'detail.analysis.ollama' : 'detail.analysis.onDevice')}</p>;
};

const Text: React.FC<{ title: string; text: string }> = ({ title, text }) => {
  if (!text || text === '-') return null;
  return (
    <div>
      <h3 className="mb-2 font-semibold text-white">{title}</h3>
      <p className="max-w-prose whitespace-pre-wrap leading-relaxed text-slate-300">{text}</p>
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

const report = (theory: Theory, detail: TheoryDetail, language: Language, t: (key: string) => string) =>
  downloadFactCheckReport({
    generatedAt: new Date().toISOString(),
    reportType: 'THEORY',
    id: theory.id,
    title: theory.title,
    language,
    summary: detail.fullDescription,
    findings: analysisFindings(detail, t),
    references: toReportReferences(detail.sources),
    disclaimer: t('detail.reportDisclaimer'),
    metadata: { category: theory.category },
  });

const Result: React.FC<{ theory: Theory; detail: TheoryDetail }> = ({ theory, detail }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return (
    <div className="space-y-6">
      <EvidenceSummary detail={detail} />
      <Text title={t('detail.description')} text={detail.fullDescription} />
      <Text title={t('detail.origin')} text={detail.originStory} />
      <EvidenceParts detail={detail} />
      <Sources detail={detail} />
      <Button variant="ghost" size="sm" onClick={() => report(theory, detail, language, t)} icon={<Download size={16} />}>{t('detail.report')}</Button>
      <AIDisclaimer />
    </div>
  );
};

/** The analysis of an AI model: an offer, a running request, a failure or a result. */
export const TheoryAnalysis: React.FC<{ theory: Theory }> = ({ theory }) => {
  const { t } = useTranslation();
  const { settings } = useSettings();
  const { detail, isRunning, error, create } = useTheoryAnalysis(theory);

  return (
    <section aria-labelledby="analysis" className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/40 p-5 md:p-6">
      <h2 id="analysis" className="text-lg font-semibold text-white">{t('detail.analysis.title')}</h2>
      {error && <p role="alert" className="rounded-lg border border-amber-700 p-3 text-sm text-amber-200">{error}</p>}
      {detail && <Result theory={theory} detail={detail} />}
      {isRunning ? <GenerationHUD mode="ANALYSIS" isVisible className="w-full" /> : (
        <div className="space-y-3">
          {!detail && <p className="max-w-prose text-slate-300">{t('detail.analysis.offer')}</p>}
          <Destination provider={settings.aiProvider} />
          <Button variant={detail ? 'secondary' : 'primary'} onClick={() => void create()} icon={detail ? <RefreshCw size={16} /> : <Sparkles size={16} />}>
            {t(detail ? 'detail.analysis.refresh' : 'detail.analysis.create')}
          </Button>
        </div>
      )}
    </section>
  );
};
