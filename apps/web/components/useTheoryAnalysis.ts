import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { useSettings } from '../contexts/SettingsContext';
import { aiConfigFromSettings, analyzeTheoryRouted, storedAnalysis, type StoredResult } from '../services/aiOrchestrationService';
import type { Theory } from '../types';
import { namedProviderError } from '../utils/providerErrors';

const THINKING_BUDGET = 2048;

/** Requests that are running, by entry. They outlive the page: leaving it and coming back must not cost twice. */
const running = new Map<string, Promise<StoredResult>>();

function runOnce(id: string, request: () => Promise<StoredResult>): Promise<StoredResult> {
  const current = running.get(id) ?? request().finally(() => running.delete(id));
  running.set(id, current);
  return current;
}

export interface TheoryAnalysis {
  result: StoredResult | null;
  isRunning: boolean;
  /** Why the last attempt failed. An earlier analysis stays visible. */
  error: string | null;
  create: () => void;
}

/** The stored analysis, if there is one. A new one costs money and sends text, so only a person starts it. */
export function useTheoryAnalysis(theory: Theory): TheoryAnalysis {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { settings, addLog } = useSettings();
  const [result, setResult] = useState<StoredResult | null>(null);
  const [request, setRequest] = useState(() => running.get(theory.id) ?? null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    // A new analysis can be faster than the storage. Without storage, a new one is still possible.
    storedAnalysis(theory.id).then((stored) => current && setResult((newer) => newer ?? stored)).catch(() => undefined);
    return () => void (current = false);
  }, [theory.id]);

  useEffect(() => {
    if (!request) return undefined;
    let current = true;
    const fail = ({ message }: Error) => {
      addLog(`Analysis: ${message}`, 'error');
      if (current) setError(namedProviderError(message, language) ?? t('detail.analysis.failed'));
    };
    request.then((created) => current && setResult(created)).catch(fail).finally(() => current && setRequest(null));
    return () => void (current = false);
  }, [request, language, addLog, t]);

  const create = () => {
    setError(null);
    const config = aiConfigFromSettings(settings, { thinkingBudget: THINKING_BUDGET, forceRefresh: true });
    setRequest(runOnce(theory.id, async () => ({ detail: await analyzeTheoryRouted(theory, language, config), language })));
  };

  return { result, isRunning: request !== null, error, create };
}
