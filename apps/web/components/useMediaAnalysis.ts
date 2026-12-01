import { useEffect, useState } from 'react';
import { analyzeMediaWithGemini } from '../services/geminiService';
import type { AppSettings, Language, MediaAnalysisResponse, MediaItem } from '../types';

type Settings = Pick<AppSettings, 'aiModelVersion' | 'thinkingBudget'>;

interface Result {
  /** What was requested. A result that belongs to an earlier request is not shown. */
  request: string;
  analysis: MediaAnalysisResponse | null;
}

/** The analysis of a media item for the current settings. `analysis` is null while loading and after an error. */
export function useMediaAnalysis(item: MediaItem | null, language: Language, settings: Settings) {
  const { aiModelVersion: model, thinkingBudget } = settings;
  const request = JSON.stringify([item?.id, language, model, thinkingBudget]);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!item) return undefined;
    let current = true;
    const load = async () => {
      const analysis = await analyzeMediaWithGemini(item, language, { model, thinkingBudget }).catch(() => null);
      if (current) setResult({ request, analysis });
    };
    void load();
    return () => {
      current = false;
    };
  }, [item, language, model, thinkingBudget, request]);

  const ready = result?.request === request;
  return { analysis: ready ? result.analysis : null, loading: item !== null && !ready };
}
