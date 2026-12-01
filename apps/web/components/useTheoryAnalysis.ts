import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { useSettings } from '../contexts/SettingsContext';
import { aiConfigFromSettings, analyzeTheoryRouted, storedAnalysis, type StoredResult } from '../services/aiOrchestrationService';
import type { Theory } from '../types';
import { namedProviderError } from '../utils/providerErrors';

const THINKING_BUDGET = 2048;

export interface TheoryAnalysis {
  result: StoredResult | null;
  isRunning: boolean;
  /** Why the last attempt failed. An earlier analysis stays visible. */
  error: string | null;
  create: () => Promise<void>;
}

/** The stored analysis, if there is one. A new one costs money and sends text, so only a person starts it. */
export function useTheoryAnalysis(theory: Theory): TheoryAnalysis {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { settings, addLog } = useSettings();
  const [result, setResult] = useState<StoredResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    // A new analysis can be faster than the storage. Without storage, a new one is still possible.
    storedAnalysis(theory.id).then((stored) => current && setResult((newer) => newer ?? stored)).catch(() => undefined);
    return () => void (current = false);
  }, [theory.id]);

  const create = async () => {
    setIsRunning(true);
    setError(null);
    try {
      const config = aiConfigFromSettings(settings, { thinkingBudget: THINKING_BUDGET, forceRefresh: true });
      setResult({ detail: await analyzeTheoryRouted(theory, language, config), language });
    } catch (cause) {
      const { message } = cause as Error;
      setError(namedProviderError(message, language) ?? t('detail.analysis.failed'));
      addLog(`Analysis: ${message}`, 'error');
    } finally {
      setIsRunning(false);
    }
  };

  return { result, isRunning, error, create };
}
