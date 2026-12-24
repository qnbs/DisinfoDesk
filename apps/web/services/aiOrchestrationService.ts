/**
 * Provider-aware routing for theory analysis, satire, and editor enhancements.
 * Gemini-specific features (Search grounding, images) stay in geminiService.
 */
import type {
  AIProvider,
  AnalysisExecution,
  MediaAnalysisResponse,
  MediaItem,
  Language,
  Theory,
  TheoryDetail,
  SatireOptions,
  SatireResponse,
  StoredAnalysis,
} from '../types';
import { dbService } from './dbService';
import { sanitizeAIOutput } from './aiGuardService';
import { madeByOf } from '../utils/madeBy';
import { callProvider } from './aiProviderService';
import { checkRateLimit } from './aiCostService';
import { generateChromeBuiltInText, type ChromeModelId } from './chromeBuiltInService';
import {
  hasSatireContent,
  validateSatireResponse,
  validateEnhanceTags,
} from './aiValidationSchemas';
import type { AppSettings } from '../types';
import { cleanJsonOutput } from '../utils/aiJsonParsing';
import { sourcesOf } from '@/data/references';
import { normalizeSources } from '@/utils/sourceAttribution';
import { toTheoryDetail } from './analysisResult';
import { analyzeMediaWithProvider } from './mediaAnalysis';
import { PROMPT_VERSION, enhancePrompt, satirePrompt, theoryPrompt } from './prompts';

import type { HybridExecutionMode, HybridResultEnvelope } from './hybrid/types';
import { EVIDENCE_RULE_VERSIONS, HYBRID_SCHEMA_VERSION } from './hybrid/types';
import { ExecutionUnavailableError, combineSignals, executionMode, executionSignal, planForTask, requireProvider } from './hybrid/executionAccess';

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

async function analyzeTheoryViaProviders(
  theory: Theory,
  language: Language,
  config: AIRequestConfig
): Promise<TheoryDetail> {
  config.signal?.throwIfAborted();
  const prompt = theoryPrompt(theory, language, 'retrievalOff');
  checkRateLimit(config.provider);

  if (config.provider === 'chrome') {
    const modelId = isChromeModel(config.model) ? config.model : 'chrome-gemini-nano';
    const text = await generateChromeBuiltInText(prompt, language, modelId, config.signal, 'analyzeTheory');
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
      task: 'analyzeTheory',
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
  execution?: AnalysisExecution;
  /** What the user wrote about it in the fact check. */
  notes?: string;
}

const toResult = ({ data, language, execution, notes }: StoredAnalysis): StoredResult => ({
  detail: { ...data, sources: normalizeSources(data.sources) }, language, execution, ...(notes && { notes }),
});

/** The stored analysis of an entry, or null. Never asks a provider. */
export async function storedAnalysis(theoryId: string): Promise<StoredResult | null> {
  const stored = await dbService.getAnalysis(theoryId);
  return stored ? toResult(stored) : null;
}

/** Everything saved about an entry, the newest first: its analysis and the fact checks, which have notes. */
export async function savedAnalysesOf(theoryId: string): Promise<StoredResult[]> {
  const records = await dbService.getAll<StoredAnalysis>('analyses');
  return records
    .filter(({ id }) => id === theoryId || id.startsWith(`fc_${theoryId}_`))
    .sort((a, b) => b.timestamp - a.timestamp)
    .map(toResult);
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
      signal: config.signal,
    });
  }
  return analyzeTheoryViaProviders(theory, language, config);
}

type TheoryEnvelope = HybridResultEnvelope<TheoryDetail | import('./hybrid/evidenceHeuristics').OfflineClaimAssessment>;

export function analysisRequestKey(theory: Theory, language: Language, config: AIRequestConfig): string {
  const { provider, model, temperature, thinkingBudget, ollamaEndpoint, hybridExecutionMode } = config;
  const { id, title, shortDescription, tags, originYear, lastEdited, factCheckNoteDe, factCheckNoteEn, counterArgumentsDe, counterArgumentsEn } = theory;
  const input = language === 'de' ? [factCheckNoteDe, counterArgumentsDe] : [factCheckNoteEn, counterArgumentsEn];
  return JSON.stringify([HYBRID_SCHEMA_VERSION, PROMPT_VERSION, EVIDENCE_RULE_VERSIONS, id, title, shortDescription, tags, originYear, lastEdited, sourcesOf(theory), input, language, provider,
    model, temperature, thinkingBudget, provider === 'ollama' ? ollamaEndpoint : null,
    hybridExecutionMode ?? 'selected-provider']);
}

const activeAnalyses = new Map<string, AbortController>();

async function runAnalysis(theory: Theory, language: Language, config: AIRequestConfig): Promise<TheoryEnvelope> {
  const mode = config.hybridExecutionMode ?? 'selected-provider';
  const runProvider = async () => {
    const detail = await runConfiguredProviderForTheory(theory, language, config);
    return {
      data: detail,
      model: detail.origin?.model ?? config.model ?? config.provider,
      retrievalMode: detail.origin?.retrieved ? 'grounded-web' as const : 'none' as const,
      sourceIds: detail.sources?.flatMap((source) => source.url ? [source.url] : []) ?? [],
    };
  };
  if (mode === 'selected-provider') {
    const plan = planForTask('analyzeTheory', config, true);
    if (plan.primary !== 'provider') throw new ExecutionUnavailableError('analyzeTheory');
    const { data, model, retrievalMode, sourceIds } = await runProvider();
    return {
      schemaVersion: HYBRID_SCHEMA_VERSION, taskId: 'analyzeTheory', requestedMode: mode,
      requestedEngine: plan.requestedEngine, actualEngine: plan.requestedEngine, providerId: config.provider,
      modelOrRuleVersion: model, retrievalMode, sourceIds,
      abstained: false, limitations: [], timestamp: Date.now(), data,
    };
  }
  const [{ executeWithHybridPolicy }] = await Promise.all([hybridRuntime(), evidenceRuntime()]);
  return executeWithHybridPolicy({
    taskId: 'analyzeTheory', mode, provider: config.provider, model: config.model, language,
    input: { theory, language }, signal: config.signal,
    isOnline: typeof navigator === 'undefined' || navigator.onLine,
    endpoint: config.ollamaEndpoint, runProvider,
  });
}

/** An analysis by rules must not replace one by a model, which cost time or money and cannot be made again without a key. */
async function mayStore({ actualEngine }: TheoryEnvelope, theoryId: string): Promise<boolean> {
  if (actualEngine !== 'deterministic-heuristic') return true;
  // A record that cannot be read may be such an analysis, so it stays too.
  const stored = await storedAnalysis(theoryId).catch(() => undefined);
  if (stored === undefined) return false;
  if (!stored) return true;
  // The oldest records say nothing about their origin. Only rules add a notice to the sources.
  return stored.execution
    ? stored.execution.actualEngine === 'deterministic-heuristic'
    : stored.detail.sources.some(({ provenance }) => provenance === 'NOTICE');
}

async function storeAnalysis(record: Parameters<typeof dbService.saveAnalysis>[0], envelope: TheoryEnvelope, signal: AbortSignal): Promise<void> {
  if (!(await mayStore(envelope, record.id))) return;
  await dbService.saveAnalysis(record, signal).catch(() => {
    signal.throwIfAborted();
    throw new Error('ANALYSIS_SAVE_FAILED');
  });
}

const CAUSE_OF_FALLBACK: Record<string, string> = {
  'policy-heuristics-only': 'RULES_INSUFFICIENT', auth: 'PROVIDER_KEY_REJECTED', quota: 'PROVIDER_QUOTA',
};

/** Neither a provider nor the rules had a result. Names the cause if the user can do something about it. */
function withoutResult({ fallbackReason }: TheoryEnvelope): Error {
  const cause = CAUSE_OF_FALLBACK[fallbackReason ?? ''];
  return cause ? new Error(cause) : new ExecutionUnavailableError('analyzeTheory');
}

async function analysisDetail(envelope: TheoryEnvelope, theory: Theory, language: Language): Promise<TheoryDetail> {
  const { data } = envelope;
  if (!data || envelope.abstained) throw withoutResult(envelope);
  if ('recordId' in data) {
    const { offlineAssessmentToTheoryDetail } = await evidenceRuntime();
    return offlineAssessmentToTheoryDetail({ theory, assessment: data, language });
  }
  return data;
}

/** The stored analysis if it answers exactly this request, or null. Never asks a provider. */
export async function matchingAnalysis(theory: Theory, language: Language, config: AIRequestConfig): Promise<StoredResult | null> {
  const hybridExecutionMode = executionMode(config.hybridExecutionMode);
  const plan = planForTask('analyzeTheory', { ...config, hybridExecutionMode }, true);
  const expectedEngine = plan.primary === 'heuristic' ? 'deterministic-heuristic' : plan.requestedEngine;
  const stored = await storedAnalysis(theory.id).catch(() => null);
  if (!stored?.execution) return null;
  const { taskId, actualEngine, cacheKey } = stored.execution;
  const expected = [theory.id, language, 'analyzeTheory', expectedEngine, analysisRequestKey(theory, language, { ...config, hybridExecutionMode })];
  return [stored.detail.id, stored.language, taskId, actualEngine, cacheKey].every((value, i) => value === expected[i]) ? stored : null;
}

export async function analyzeTheoryRecord(
  theory: Theory,
  language: Language,
  config: AIRequestConfig
): Promise<StoredResult> {
  const hybridExecutionMode = executionMode(config.hybridExecutionMode);
  const cacheKey = analysisRequestKey(theory, language, { ...config, hybridExecutionMode });
  const plan = planForTask('analyzeTheory', { ...config, hybridExecutionMode }, true);
  const request = new AbortController();
  const signals = [request.signal, executionSignal()];
  if (config.signal) signals.push(config.signal);
  const signal = combineSignals(signals);
  try {
    signal.throwIfAborted();
    if (!config.forceRefresh && plan.primary !== 'abstain') {
      const stored = await matchingAnalysis(theory, language, config);
      signal.throwIfAborted();
      if (stored) return stored;
    }

    activeAnalyses.get(theory.id)?.abort();
    activeAnalyses.set(theory.id, request);
    const envelope = await runAnalysis(theory, language, { ...config, hybridExecutionMode, signal });
    const detail = await analysisDetail(envelope, theory, language);
    signal.throwIfAborted();
    const { data: _data, ...metadata } = envelope;
    const execution = { ...metadata, analysisId: crypto.randomUUID(), cacheKey };
    await storeAnalysis({
      id: theory.id, title: theory.title, timestamp: execution.timestamp, data: detail,
      language, execution,
    }, envelope, signal);
    signal.throwIfAborted();
    return { detail, language, execution };
  } finally {
    if (activeAnalyses.get(theory.id) === request) activeAnalyses.delete(theory.id);
    request.abort();
  }
}

export async function analyzeTheoryRouted(theory: Theory, language: Language, config: AIRequestConfig): Promise<TheoryDetail> {
  return (await analyzeTheoryRecord(theory, language, config)).detail;
}

export async function generateSatireRouted(
  language: Language,
  options: SatireOptions | undefined,
  config: AIRequestConfig
): Promise<SatireResponse> {
  config = { ...config, signal: requireProvider('generateSatire', config) };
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
      task: 'generateSatire',
      maxTokens: 2048,
      responseFormat: 'json',
      thinkingBudget: config.thinkingBudget,
      ollamaEndpoint: config.ollamaEndpoint,
      signal: config.signal,
    }
  );
  const answer: unknown = JSON.parse(cleanJsonOutput(result.text));
  return { ...validateSatireResponse(answer), ...(hasSatireContent(answer) && { madeBy: madeByOf(result) }) };
}

export async function enhanceTheoryContentRouted(
  currentTitle: string,
  currentDesc: string,
  mode: 'EXPAND' | 'RED_TEAM' | 'TAGS',
  language: Language,
  config: AIRequestConfig
): Promise<string | string[]> {
  config = { ...config, signal: requireProvider('enhanceTheory', config) };
  if (config.provider === 'gemini') {
    return await (await gemini()).enhanceTheoryContent(currentTitle, currentDesc, mode, language, config.signal);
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
  const signal = requireProvider('generateImage', config);
  return (await gemini()).generateTheoryImage(theory, language, customPrompt, signal);
}

export async function analyzeMediaRouted(item: MediaItem, language: Language, config: AIRequestConfig): Promise<MediaAnalysisResponse> {
  const signal = requireProvider('analyzeMedia', config);
  if (config.provider !== 'gemini') return analyzeMediaWithProvider(item, language, { ...config, signal });
  return (await gemini()).analyzeMediaWithGemini(item, language, { model: config.model, thinkingBudget: config.thinkingBudget, signal });
}
