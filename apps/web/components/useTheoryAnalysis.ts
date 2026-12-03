import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { useSettings } from '../contexts/SettingsContext';
import { aiConfigFromSettings, analysisRequestKey, analyzeTheoryRecord, storedAnalysis, type StoredResult } from '../services/aiOrchestrationService';
import { isAbortError } from '../services/hybrid/types';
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
  isHistorical: boolean;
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
  const config = aiConfigFromSettings(settings, { thinkingBudget: THINKING_BUDGET, forceRefresh: true });
  const key = analysisRequestKey(theory, language, config);
  const [saved, setSaved] = useState<StoredResult | null>(null);
  const [pending, setPending] = useState<{ key: string; promise: Promise<StoredResult> }>();
  const [failure, setFailure] = useState<{ key: string; text: string }>();
  const request = pending?.key === key ? pending.promise : running.get(key);
  const result = saved?.detail.id === theory.id ? saved : null;

  useEffect(() => {
    let current = true;
    // A new analysis can be faster than the storage. Without storage, a new one is still possible.
    storedAnalysis(theory.id).then((stored) => {
      if (current) setSaved((newer) => newer?.detail.id === theory.id ? newer : stored);
    }).catch(() => undefined);
    return () => void (current = false);
  }, [theory.id]);

  useEffect(() => {
    if (!request) return undefined;
    let current = true;
    const fail = (error: Error) => {
      if (!current || isAbortError(error)) return;
      const { message } = error;
      addLog(`Analysis: ${message}`, 'error');
      setFailure({ key, text: namedProviderError(message, language) ?? t('detail.analysis.failed') });
    };
    request.then((created) => { if (current) setSaved(created); }).catch(fail).finally(() => {
      if (current) setPending((entry) => entry?.promise === request ? undefined : entry);
    });
    return () => void (current = false);
  }, [request, key, language, addLog, t]);

  const create = () => {
    setFailure(undefined);
    setPending({ key, promise: runOnce(key, () => analyzeTheoryRecord(theory, language, config)) });
  };

  return {
    result,
    isHistorical: result !== null && result.execution?.cacheKey !== key,
    isRunning: Boolean(request),
    error: failure?.key === key ? failure.text : null,
    create,
  };
}
