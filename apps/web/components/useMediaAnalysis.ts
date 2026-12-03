import { useEffect, useState } from 'react';
import { analyzeMediaRouted } from '../services/aiOrchestrationService';
import { planForTask } from '../services/hybrid/executionAccess';
import type { AppSettings, Language, MediaAnalysisResponse, MediaItem } from '../types';

type Settings = Pick<AppSettings, 'aiProvider' | 'aiModelVersion' | 'thinkingBudget' | 'hybridExecutionMode'>;

interface Result {
  /** What was requested. A result that belongs to an earlier request is not shown. */
  request: string;
  analysis: MediaAnalysisResponse | null;
}

/** The analysis of a media item for the current settings. `analysis` is null while loading and after an error. */
export function useMediaAnalysis(item: MediaItem | null, language: Language, settings: Settings) {
  const { aiProvider: provider, aiModelVersion: model, thinkingBudget, hybridExecutionMode } = settings;
  const available = planForTask('analyzeMedia', { provider, hybridExecutionMode }).primary === 'provider';
  const request = JSON.stringify([item?.id, language, provider, model, thinkingBudget, hybridExecutionMode]);
  const [result, setResult] = useState<Result | null>(null);
  const [requested, setRequested] = useState<{ key: string }>();

  useEffect(() => {
    if (!item || !available || requested?.key !== request) return undefined;
    const controller = new AbortController();
    const load = async () => {
      const analysis = await analyzeMediaRouted(item, language, {
        provider, model, thinkingBudget, hybridExecutionMode, signal: controller.signal,
      }).catch(() => null);
      if (!controller.signal.aborted) setResult({ request, analysis });
    };
    void load();
    return () => {
      controller.abort();
    };
  }, [item, language, provider, model, thinkingBudget, hybridExecutionMode, request, available, requested]);

  const ready = result?.request === request;
  return {
    analysis: available && ready ? result.analysis : null,
    loading: available && requested?.key === request && !ready,
    available,
    create: () => { setResult(null); setRequested({ key: request }); },
  };
}
