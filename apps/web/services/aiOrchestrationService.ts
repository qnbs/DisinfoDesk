/**
 * Provider-aware routing for theory analysis, satire, and editor enhancements.
 * Gemini-specific features (Search grounding, images) stay in geminiService.
 */
import type {
  AIProvider,
  Language,
  Theory,
  TheoryDetail,
  SatireOptions,
  SatireResponse,
} from '../types';
import { dbService } from './dbService';
import { sanitizeAIOutput } from './aiGuardService';
import { callProvider } from './aiProviderService';
import { checkRateLimit } from './aiCostService';
import { generateChromeBuiltInText, type ChromeModelId } from './chromeBuiltInService';
import {
  validateSatireResponse,
  validateEnhanceTags,
} from './aiValidationSchemas';
import type { AppSettings } from '../types';
import { cleanJsonOutput } from '../utils/aiJsonParsing';
import { normalizeSources } from '@/utils/sourceAttribution';
import { toTheoryDetail } from './analysisResult';
import { enhancePrompt, satirePrompt, theoryPrompt } from './prompts';

import type { HybridExecutionMode } from './hybrid/types';

/** The SDK is large and needed only for a request, so it is not part of the start of the app. */
const gemini = () => import('./geminiService');
const hybridRuntime = () => import('./hybrid/routingPolicy');
const evidenceRuntime = () => import('./hybrid/evidenceHeuristics');

export interface AIRequestConfig {
  provider: AIProvider;
  model?: string;
  temperature?: number;
  thinkingBudget?: number;
  ollamaEndpoint?: string;
  hybridExecutionMode?: HybridExecutionMode;
  forceRefresh?: boolean;
  signal?: AbortSignal;
}

/** Map persisted app settings to orchestration config. */
export function aiConfigFromSettings(
  settings: AppSettings,
  overrides?: Partial<AIRequestConfig>
): AIRequestConfig {
  return {
    provider: settings.aiProvider,
    model: settings.aiModelVersion,
    temperature: settings.aiTemperature,
    thinkingBudget: settings.thinkingBudget,
    ollamaEndpoint: settings.ollamaEndpoint,
    hybridExecutionMode: settings.hybridExecutionMode,
    ...overrides,
  };
}

function isChromeModel(model?: string): model is ChromeModelId {
  return model === 'chrome-gemini-nano' || model === 'chrome-gemini-nano-multilingual';
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException('The operation was aborted.', 'AbortError');
  }
}

async function persistAnalysis(
  theory: Theory,
  language: Language,
  result: TheoryDetail
): Promise<void> {
  await dbService
    .saveAnalysis({
      id: theory.id,
      title: theory.title,
      timestamp: Date.now(),
      data: result,
      language,
    })
    .catch((err) => {
      if (import.meta.env.DEV) console.error(err);
    });
}

async function analyzeTheoryViaProviders(
  theory: Theory,
  language: Language,
  config: AIRequestConfig
): Promise<TheoryDetail> {
  throwIfAborted(config.signal);
  const prompt = theoryPrompt(theory, language, 'retrievalOff');
  checkRateLimit(config.provider);

  if (config.provider === 'chrome') {
    const modelId = isChromeModel(config.model) ? config.model : 'chrome-gemini-nano';
    const text = await generateChromeBuiltInText(prompt, language, modelId, config.signal);
    return toTheoryDetail(theory, { text, provider: 'chrome', model: modelId });
  }

  const result = await callProvider(
    config.provider,
    [{ role: 'user', content: prompt }],
    {
      model: config.model,
      temperature: config.temperature ?? 0.4,
      maxTokens: 4096,
      responseFormat: 'json',
      thinkingBudget: config.thinkingBudget,
      ollamaEndpoint: config.ollamaEndpoint,
      signal: config.signal,
    }
  );

  return toTheoryDetail(theory, result);
}

export interface StoredResult {
  detail: TheoryDetail;
  /** Can differ from the language of the app; only one analysis of an entry is stored. */
  language: Language;
}

/** The stored analysis of an entry, or null. Never asks a provider. */
export async function storedAnalysis(theoryId: string): Promise<StoredResult | null> {
  const stored = await dbService.getAnalysis(theoryId);
  if (!stored) return null;
  return { detail: { ...stored.data, sources: normalizeSources(stored.data.sources) }, language: stored.language };
}

async function runConfiguredProviderForTheory(
  theory: Theory,
  language: Language,
  config: AIRequestConfig,
): Promise<TheoryDetail> {
  if (config.provider === 'gemini') {
    return (await gemini()).analyzeTheoryWithGemini(theory, language, {
      model: config.model,
      thinkingBudget: config.thinkingBudget,
      forceRefresh: config.forceRefresh,
    });
  }
  const result = await analyzeTheoryViaProviders(theory, language, config);
  await persistAnalysis(theory, language, result);
  return result;
}

async function analyzeTheoryWithHybridPolicy(
  theory: Theory,
  language: Language,
  config: AIRequestConfig,
): Promise<TheoryDetail> {
  const [{ executeWithHybridPolicy }, { offlineAssessmentToTheoryDetail }] = await Promise.all([
    hybridRuntime(),
    evidenceRuntime(),
  ]);
  const mode = config.hybridExecutionMode ?? 'selected-provider';
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  const envelope = await executeWithHybridPolicy<
    { theory: Theory; language: Language },
    TheoryDetail | import('./hybrid/evidenceHeuristics').OfflineClaimAssessment
  >({
    taskId: 'analyzeTheory',
    mode,
    provider: config.provider,
    language,
    input: { theory, language },
    signal: config.signal,
    isOnline,
    endpoint: config.ollamaEndpoint,
    runProvider: async () => {
      const detail = await runConfiguredProviderForTheory(theory, language, config);
      return { data: detail, model: config.model ?? config.provider };
    },
  });

  if (envelope.actualEngine === 'deterministic-heuristic' && envelope.data && 'recordId' in envelope.data) {
    return offlineAssessmentToTheoryDetail({ theory, assessment: envelope.data, language });
  }
  if (!envelope.abstained && envelope.data && 'fullDescription' in envelope.data) {
    return envelope.data;
  }
  throw new Error(`HYBRID_EXECUTION_ABSTAINED: ${envelope.fallbackReason ?? 'unavailable'}`);
}

/**
 * Analyze a theory using the configured AI provider and active hybrid execution mode (#437).
 */
export async function analyzeTheoryRouted(
  theory: Theory,
  language: Language,
  config: AIRequestConfig
): Promise<TheoryDetail> {
  if (!config.forceRefresh) {
    const stored = await storedAnalysis(theory.id).catch(() => null);
    if (stored?.language === language) return stored.detail;
  }

  if (config.hybridExecutionMode && config.hybridExecutionMode !== 'selected-provider') {
    return analyzeTheoryWithHybridPolicy(theory, language, config);
  }
  return runConfiguredProviderForTheory(theory, language, config);
}

export async function generateSatireRouted(
  language: Language,
  options: SatireOptions | undefined,
  config: AIRequestConfig
): Promise<SatireResponse> {
  throwIfAborted(config.signal);
  if (config.provider === 'gemini') {
    return await (await gemini()).generateSatireTheory(language, options, config.signal);
  }

  checkRateLimit(config.provider);
  const prompt = satirePrompt(language, options);

  if (config.provider === 'chrome') {
    const modelId = isChromeModel(config.model) ? config.model : 'chrome-gemini-nano';
    const text = await generateChromeBuiltInText(prompt, language, modelId, config.signal);
    return validateSatireResponse(JSON.parse(cleanJsonOutput(text)));
  }

  const result = await callProvider(
    config.provider,
    [{ role: 'user', content: prompt }],
    {
      model: config.model,
      temperature: 0.85,
      maxTokens: 2048,
      responseFormat: 'json',
      thinkingBudget: config.thinkingBudget,
      ollamaEndpoint: config.ollamaEndpoint,
      signal: config.signal,
    }
  );
  return validateSatireResponse(JSON.parse(cleanJsonOutput(result.text)));
}

export async function enhanceTheoryContentRouted(
  currentTitle: string,
  currentDesc: string,
  mode: 'EXPAND' | 'RED_TEAM' | 'TAGS',
  language: Language,
  config: AIRequestConfig
): Promise<string | string[]> {
  throwIfAborted(config.signal);
  if (config.provider === 'gemini') {
    return await (await gemini()).enhanceTheoryContent(currentTitle, currentDesc, mode, language);
  }

  const prompt = enhancePrompt(mode, { title: currentTitle, draft: currentDesc }, language);

  checkRateLimit(config.provider);

  if (config.provider === 'chrome') {
    const modelId = isChromeModel(config.model) ? config.model : 'chrome-gemini-nano';
    const text = await generateChromeBuiltInText(prompt, language, modelId, config.signal);
    if (mode === 'TAGS') {
      try {
        const json = JSON.parse(cleanJsonOutput(text));
        return validateEnhanceTags(json);
      } catch {
        return [];
      }
    }
    return sanitizeAIOutput(text);
  }

  const result = await callProvider(
    config.provider,
    [{ role: 'user', content: prompt }],
    {
      model: config.model,
      temperature: config.temperature ?? 0.7,
      maxTokens: 2048,
      responseFormat: mode === 'TAGS' ? 'json' : 'text',
      thinkingBudget: config.thinkingBudget,
      ollamaEndpoint: config.ollamaEndpoint,
      signal: config.signal,
    }
  );

  if (mode === 'TAGS') {
    try {
      return validateEnhanceTags(JSON.parse(cleanJsonOutput(result.text)));
    } catch {
      return [];
    }
  }
  return sanitizeAIOutput(result.text);
}

/**
 * Image generation is Gemini-only today.
 */
export async function generateTheoryImageRouted(
  theory: Theory,
  language: Language,
  config: AIRequestConfig,
  customPrompt?: string
): Promise<string | null> {
  if (config.provider !== 'gemini') {
    throw new Error(
      'IMAGE_GEMINI_ONLY: Theory image generation requires Google Gemini. Switch provider in Settings or use art engine.'
    );
  }
  return await (await gemini()).generateTheoryImage(theory, language, customPrompt);
}
