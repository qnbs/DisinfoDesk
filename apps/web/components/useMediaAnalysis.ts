import { useEffect, useRef, useState } from 'react';
import { analyzeMediaRouted } from '../services/aiOrchestrationService';
import { executionSignal, planForTask } from '../services/hybrid/executionAccess';
import type { AppSettings, Language, MediaAnalysisResponse, MediaItem } from '../types';

type Settings = Pick<AppSettings, 'aiProvider' | 'aiModelVersion' | 'thinkingBudget' | 'hybridExecutionMode'>;

interface Result {
  request: string;
  analysis: MediaAnalysisResponse | null;
}

/** Media inference starts from the explicit action and belongs to that entry and configuration. */
export function useMediaAnalysis(item: MediaItem | null, language: Language, settings: Settings) {
  const { aiProvider: provider, aiModelVersion: model, thinkingBudget, hybridExecutionMode } = settings;
  const available = item !== null && planForTask('analyzeMedia', { provider, hybridExecutionMode }).primary === 'provider';
  const request = JSON.stringify([item?.id, language, provider, model, thinkingBudget, hybridExecutionMode]);
  const [result, setResult] = useState<Result | null>(null);
  const [pending, setPending] = useState<{ request: string; signal: AbortSignal }>();
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => { controllerRef.current?.abort(); };
  }, [request]);

  const create = () => {
    if (!item || !available) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const signal = executionSignal(controller.signal);
    setResult(null);
    setPending({ request, signal });
    void analyzeMediaRouted(item, language, { provider, model, thinkingBudget, hybridExecutionMode, signal })
      .catch(() => null)
      .then((analysis) => {
        if (signal.aborted) return;
        setResult({ request, analysis });
        setPending(undefined);
        controllerRef.current = null;
      });
  };

  return {
    analysis: available && result?.request === request ? result.analysis : null,
    loading: pending?.request === request && !pending.signal.aborted,
    available,
    create,
  };
}
