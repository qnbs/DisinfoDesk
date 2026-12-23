import { useEffect, useRef, useState } from 'react';
import { analyzeMediaRouted } from '../services/aiOrchestrationService';
import { dbService } from '../services/dbService';
import { executionSignal, planForTask } from '../services/hybrid/executionAccess';
import type { AppSettings, Language, MediaAnalysisResponse, MediaItem } from '../types';

type Settings = Pick<AppSettings, 'aiProvider' | 'aiModelVersion' | 'thinkingBudget' | 'hybridExecutionMode'>;

interface Result {
  request: string;
  analysis: MediaAnalysisResponse | null;
  /** Why there is no analysis; the message of the error. */
  error?: string;
}

function useSavedMediaAnalysis(itemId: string | undefined, language: Language, created: MediaAnalysisResponse | null) {
  const request = JSON.stringify([itemId, language]);
  const [saved, setSaved] = useState<Result | null>(null);

  useEffect(() => {
    if (!itemId) return undefined;
    let current = true;
    void dbService.getMediaAnalysis(itemId).then((record) => {
      if (!current) return;
      const analysis = record?.id === itemId && record.language === language ? record.data : null;
      setSaved(analysis ? { request, analysis } : null);
    }).catch(() => undefined);
    return () => { current = false; };
  }, [created, itemId, language, request]);

  return saved?.request === request ? saved.analysis : null;
}

const NO_OUTCOME: Omit<Result, 'request'> = { analysis: null };
const outcomeOf = (result: Result | null, request: string) => (result?.request === request ? result : NO_OUTCOME);

/** Media inference starts from the explicit action and belongs to that entry and configuration. */
export function useMediaAnalysis(item: MediaItem | null, language: Language, settings: Settings) {
  const { aiProvider: provider, aiModelVersion: model, thinkingBudget, hybridExecutionMode } = settings;
  const available = item !== null && planForTask('analyzeMedia', { provider, hybridExecutionMode }).primary === 'provider';
  const request = JSON.stringify([item?.id, language, provider, model, thinkingBudget, hybridExecutionMode]);
  const [result, setResult] = useState<Result | null>(null);
  const [pending, setPending] = useState<{ request: string; signal: AbortSignal }>();
  const controllerRef = useRef<AbortController | null>(null);
  const { analysis: created, error } = outcomeOf(result, request);
  const historical = useSavedMediaAnalysis(item?.id, language, created);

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
      .then((analysis): Omit<Result, 'request'> => ({ analysis }), (error: Error) => ({ analysis: null, error: error.message }))
      .then((outcome) => {
        if (signal.aborted) return;
        setResult({ request, ...outcome });
        setPending(undefined);
        controllerRef.current = null;
      });
  };

  return {
    analysis: created ?? historical,
    isHistorical: created === null && historical !== null,
    error,
    loading: pending?.request === request && !pending.signal.aborted,
    available,
    create,
  };
}
