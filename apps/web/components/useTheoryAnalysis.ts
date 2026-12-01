import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { useSettings } from '../contexts/SettingsContext';
import { aiConfigFromSettings, analyzeTheoryRouted, storedAnalysis } from '../services/aiOrchestrationService';
import type { Theory, TheoryDetail } from '../types';
import { namedProviderError } from '../utils/providerErrors';

const THINKING_BUDGET = 2048;

export interface TheoryAnalysis {
  detail: TheoryDetail | null;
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
  const [detail, setDetail] = useState<TheoryDetail | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    // Without storage there is nothing stored, and a new analysis is still possible.
    storedAnalysis(theory.id, language).then((stored) => current && setDetail(stored)).catch(() => undefined);
    return () => void (current = false);
  }, [theory.id, language]);

  const create = async () => {
    setIsRunning(true);
    setError(null);
    try {
      const config = aiConfigFromSettings(settings, { thinkingBudget: THINKING_BUDGET, forceRefresh: true });
      setDetail(await analyzeTheoryRouted(theory, language, config));
    } catch (cause) {
      const { message } = cause as Error;
      setError(namedProviderError(message, language) ?? t('detail.analysis.failed'));
      addLog(`Analysis: ${message}`, 'error');
    } finally {
      setIsRunning(false);
    }
  };

  return { detail, isRunning, error, create };
}
