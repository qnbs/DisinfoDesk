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
  RawTheoryAnalysisJSON,
} from '../types';
import { dbService } from './dbService';
import { wrapUserContent, sanitizeAIOutput } from './aiGuardService';
import { callProvider } from './aiProviderService';
import { checkRateLimit } from './aiCostService';
import { generateChromeBuiltInText, type ChromeModelId } from './chromeBuiltInService';
import {
  validateTheoryAnalysis,
  validateSatireResponse,
  validateEnhanceTags,
} from './aiValidationSchemas';
import type { AppSettings } from '../types';
import { cleanJsonOutput, flattenToString } from '../utils/aiJsonParsing';
import { normalizeSources, suggestedSources } from '@/utils/sourceAttribution';
import { promptLangLabel, translate } from '../i18n/translate';

/** The SDK is large and needed only for a request, so it is not part of the start of the app. */
const gemini = () => import('./geminiService');

export interface AIRequestConfig {
  provider: AIProvider;
  model?: string;
  temperature?: number;
  thinkingBudget?: number;
  ollamaEndpoint?: string;
  forceRefresh?: boolean;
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
    ...overrides,
  };
}

function isChromeModel(model?: string): model is ChromeModelId {
  return model === 'chrome-gemini-nano' || model === 'chrome-gemini-nano-multilingual';
}

function buildTheoryAnalysisPrompt(theory: Theory, language: Language): string {
  return translate(
    'services.prompts.analyzeTheoryOrchestration',
    {
      title: wrapUserContent('TITLE', theory.title, 200),
      desc: wrapUserContent('DESC', theory.shortDescription, 500),
      langLabel: promptLangLabel(language),
    },
    language,
  );
}

function buildSatirePrompt(language: Language, options?: SatireOptions): string {
  const topic = options?.topic || 'Office Supplies';
  const level = options?.paranoiaLevel ?? 50;
  const archetype = options?.archetype || 'General';
  return translate('services.prompts.satireJson', {
    topic: wrapUserContent('TOPIC', topic, 200),
    archetype,
    level: String(level),
    langLabel: promptLangLabel(language),
  }, language);
}

function parseTheoryJson(
  theory: Theory,
  responseText: string
): TheoryDetail {
  const text = cleanJsonOutput(responseText);
  let rawData: RawTheoryAnalysisJSON;

  try {
    const parsed = JSON.parse(text);
    rawData = validateTheoryAnalysis(parsed);
  } catch {
    rawData = {
      fullDescription: sanitizeAIOutput(responseText) || 'Analysis format error.',
      originStory: 'Data parsing failed.',
      debunking: 'Check source logs.',
      scientificConsensus: 'Unknown',
      sources: [],
    };
  }

  return {
    ...theory,
    fullDescription: flattenToString(rawData.fullDescription) || 'No data.',
    originStory: flattenToString(rawData.originStory) || '-',
    debunking: flattenToString(rawData.debunking) || '-',
    scientificConsensus: flattenToString(rawData.scientificConsensus) || '-',
    sources: suggestedSources(rawData.sources),
  };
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
  const prompt = buildTheoryAnalysisPrompt(theory, language);
  checkRateLimit(config.provider);

  if (config.provider === 'chrome') {
    const modelId = isChromeModel(config.model) ? config.model : 'chrome-gemini-nano';
    const text = await generateChromeBuiltInText(prompt, language, modelId);
    return parseTheoryJson(theory, text);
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
    }
  );

  return parseTheoryJson(theory, result.text);
}

/**
 * Analyze a theory using the configured AI provider.
 */
export async function analyzeTheoryRouted(
  theory: Theory,
  language: Language,
  config: AIRequestConfig
): Promise<TheoryDetail> {
  if (!config.forceRefresh) {
    try {
      const cached = await dbService.getAnalysis(theory.id);
      if (cached && cached.language === language) {
        return { ...cached.data, sources: normalizeSources(cached.data.sources) };
      }
    } catch {
      /* ignore */
    }
  }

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

export async function generateSatireRouted(
  language: Language,
  options: SatireOptions | undefined,
  config: AIRequestConfig
): Promise<SatireResponse> {
  if (config.provider === 'gemini') {
    return await (await gemini()).generateSatireTheory(language, options);
  }

  checkRateLimit(config.provider);
  const prompt = buildSatirePrompt(language, options);

  if (config.provider === 'chrome') {
    const modelId = isChromeModel(config.model) ? config.model : 'chrome-gemini-nano';
    const text = await generateChromeBuiltInText(prompt, language, modelId);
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
  if (config.provider === 'gemini') {
    return await (await gemini()).enhanceTheoryContent(currentTitle, currentDesc, mode, language);
  }

  const langLabel = promptLangLabel(language);
  const theory = wrapUserContent('THEORY', `${currentTitle} - ${currentDesc}`, 2200);
  const prompts = {
    EXPAND: () => translate('services.prompts.enhanceExpandRouted', {
      title: wrapUserContent('TITLE', currentTitle, 200),
      draft: wrapUserContent('DRAFT', currentDesc, 2000),
      langLabel,
    }, language),
    RED_TEAM: () => translate('services.prompts.enhanceRedTeamRouted', { theory, langLabel }, language),
    TAGS: () => translate('services.prompts.enhanceTagsRouted', { theory, langLabel }, language),
  };
  const prompt = prompts[mode]();

  checkRateLimit(config.provider);

  if (config.provider === 'chrome') {
    const modelId = isChromeModel(config.model) ? config.model : 'chrome-gemini-nano';
    const text = await generateChromeBuiltInText(prompt, language, modelId);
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
