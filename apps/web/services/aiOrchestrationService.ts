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
  SourceItem,
  RawTheoryAnalysisJSON,
} from '../types';
import { dbService } from './dbService';
import { wrapUserContent, sanitizeAIOutput } from './aiGuardService';
import { callProvider } from './aiProviderService';
import { checkRateLimit, trackCost } from './aiCostService';
import {
  analyzeTheoryWithGemini,
  enhanceTheoryContent,
  generateSatireTheory,
  generateTheoryImage,
} from './geminiService';
import { analyzeTheoryLocally, generateSatireLocally } from './localFallbackService';
import { generateChromeBuiltInText, type ChromeModelId } from './chromeBuiltInService';
import {
  validateTheoryAnalysis,
  validateSatireResponse,
  validateEnhanceTags,
} from './aiValidationSchemas';
import type { AppSettings } from '../types';
import { cleanJsonOutput, flattenToString } from '../utils/aiJsonParsing';
import { DEFAULT_MODELS } from '../config/aiModels';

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
  const langLabel = language === 'de' ? 'German' : 'English';
  return `
Analyze the conspiracy theory: ${wrapUserContent('TITLE', theory.title, 200)} (${wrapUserContent('DESC', theory.shortDescription, 500)}).
Language: ${langLabel}.

You act as a skeptical fact-checking engine. Use your knowledge; cite well-known sources in the sources array when possible.

CRITICAL: Return ONLY a valid JSON object string. No markdown fences or preamble.

Required JSON structure:
{
  "fullDescription": "Comprehensive narrative (400+ words)",
  "originStory": "History, inventors, dates",
  "debunking": "Factual refutation using logic and evidence",
  "scientificConsensus": "What experts say",
  "sources": ["List of string titles of key books/articles"]
}
`.trim();
}

function buildSatirePrompt(language: Language, options?: SatireOptions): string {
  const topic = options?.topic || 'Office Supplies';
  const level = options?.paranoiaLevel ?? 50;
  const archetype = options?.archetype || 'General';
  return `Invent a satirical conspiracy theory about ${wrapUserContent('TOPIC', topic, 200)}.
Archetype: "${archetype}". Paranoia Level: ${level}/100.
Language: ${language === 'de' ? 'German' : 'English'}.
Return ONLY JSON: { "title": "...", "content": "..." }`;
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

  const sources: SourceItem[] = [];
  if (rawData.sources && Array.isArray(rawData.sources)) {
    rawData.sources.forEach((s) => {
      const title = typeof s === 'string' ? s : (s as { title?: string }).title;
      if (title) sources.push({ title, sourceType: 'ACADEMIC' });
    });
  }

  return {
    ...theory,
    fullDescription: flattenToString(rawData.fullDescription) || 'No data.',
    originStory: flattenToString(rawData.originStory) || '-',
    debunking: flattenToString(rawData.debunking) || '-',
    scientificConsensus: flattenToString(rawData.scientificConsensus) || '-',
    sources,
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
    trackCost('chrome', modelId, prompt, text, 'analyzeTheory');
    return parseTheoryJson(theory, text);
  }

  if (config.provider === 'local') {
    const local = await analyzeTheoryLocally(theory.title, theory.shortDescription, language);
    trackCost('local', DEFAULT_MODELS.local, theory.title, local.fullDescription, 'analyzeTheory');
    return {
      ...theory,
      fullDescription: sanitizeAIOutput(local.fullDescription),
      originStory: sanitizeAIOutput(local.originStory),
      debunking: sanitizeAIOutput(local.debunking),
      scientificConsensus: sanitizeAIOutput(local.scientificConsensus),
      sources: local.sources.map((s) => ({ title: s, sourceType: 'LOCAL' as const })),
    };
  }

  const result = await callProvider(
    config.provider,
    [{ role: 'user', content: prompt }],
    {
      model: config.model,
      temperature: config.temperature ?? 0.4,
      maxTokens: 4096,
      responseFormat: 'json',
      ollamaEndpoint: config.ollamaEndpoint,
    }
  );

  trackCost(config.provider, result.model, prompt, result.text, 'analyzeTheory');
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
      if (cached && cached.language === language) return cached.data;
    } catch {
      /* ignore */
    }
  }

  try {
    if (config.provider === 'gemini') {
      const result = await analyzeTheoryWithGemini(theory, language, {
        model: config.model,
        temperature: config.temperature,
        thinkingBudget: config.thinkingBudget,
        forceRefresh: config.forceRefresh,
      });
      return result;
    }

    const result = await analyzeTheoryViaProviders(theory, language, config);
    await persistAnalysis(theory, language, result);
    return result;
  } catch (error) {
    const err = error as Error;
    if (
      err.message?.includes('MISSING_') ||
      err.message?.includes('RATE_LIMIT') ||
      err.message?.includes('CHROME_AI')
    ) {
      throw error;
    }

    if (config.provider !== 'local') {
      try {
        const local = await analyzeTheoryLocally(theory.title, theory.shortDescription, language);
        const fallback: TheoryDetail = {
          ...theory,
          fullDescription: sanitizeAIOutput(local.fullDescription),
          originStory: sanitizeAIOutput(local.originStory),
          debunking: sanitizeAIOutput(local.debunking),
          scientificConsensus: sanitizeAIOutput(local.scientificConsensus),
          sources: local.sources.map((s) => ({ title: s, sourceType: 'LOCAL' as const })),
        };
        await persistAnalysis(theory, language, fallback);
        return fallback;
      } catch {
        /* fall through */
      }
    }
    throw error;
  }
}

export async function generateSatireRouted(
  language: Language,
  options: SatireOptions | undefined,
  config: AIRequestConfig
): Promise<SatireResponse> {
  if (config.provider === 'gemini') {
    return generateSatireTheory(language, options);
  }

  try {
    checkRateLimit(config.provider);
    const prompt = buildSatirePrompt(language, options);

    if (config.provider === 'chrome') {
      const modelId = isChromeModel(config.model) ? config.model : 'chrome-gemini-nano';
      const text = await generateChromeBuiltInText(prompt, language, modelId);
      trackCost('chrome', modelId, prompt, text, 'generateSatire');
      return validateSatireResponse(JSON.parse(cleanJsonOutput(text)));
    }

    if (config.provider === 'local') {
      const local = await generateSatireLocally(options?.topic || 'Office Supplies', language);
      return { title: local.title, content: local.content };
    }

    const result = await callProvider(
      config.provider,
      [{ role: 'user', content: prompt }],
      {
        model: config.model,
        temperature: 0.85,
        maxTokens: 2048,
        responseFormat: 'json',
        ollamaEndpoint: config.ollamaEndpoint,
      }
    );
    trackCost(config.provider, result.model, prompt, result.text, 'generateSatire');
    return validateSatireResponse(JSON.parse(cleanJsonOutput(result.text)));
  } catch (error) {
    const err = error as Error;
    if (err.message?.includes('MISSING_') || err.message?.includes('RATE_LIMIT')) {
      throw error;
    }
    const local = await generateSatireLocally(options?.topic || 'Office Supplies', language);
    return { title: local.title, content: local.content };
  }
}

export async function enhanceTheoryContentRouted(
  currentTitle: string,
  currentDesc: string,
  mode: 'EXPAND' | 'RED_TEAM' | 'TAGS',
  language: Language,
  config: AIRequestConfig
): Promise<string | string[]> {
  if (config.provider === 'gemini') {
    return enhanceTheoryContent(currentTitle, currentDesc, mode, language);
  }

  const langLabel = language === 'de' ? 'German' : 'English';
  let prompt = '';

  if (mode === 'EXPAND') {
    prompt = `Expand this conspiracy theory description into a compelling 3-paragraph narrative dossier.
Title: ${wrapUserContent('TITLE', currentTitle, 200)}.
Draft: ${wrapUserContent('DRAFT', currentDesc, 2000)}.
Language: ${langLabel}.`;
  } else if (mode === 'RED_TEAM') {
    prompt = `Critique this conspiracy theory. List 3 major logical fallacies or gaps.
Theory: ${wrapUserContent('THEORY', `${currentTitle} - ${currentDesc}`, 2200)}.
Language: ${langLabel}. Bullet points only.`;
  } else {
    prompt = `Generate 8 metadata tags as JSON array only: { "tags": ["tag1", ...] }
Theory: ${wrapUserContent('THEORY', `${currentTitle} - ${currentDesc}`, 2200)}.
Language: ${langLabel}.`;
  }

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

  if (config.provider === 'local') {
    const local = await import('./localFallbackService').then((m) =>
      m.generateTextLocally(prompt, 512)
    );
    if (mode === 'TAGS') {
      try {
        return validateEnhanceTags(JSON.parse(cleanJsonOutput(local.text)));
      } catch {
        return [];
      }
    }
    return sanitizeAIOutput(local.text);
  }

  const result = await callProvider(
    config.provider,
    [{ role: 'user', content: prompt }],
    {
      model: config.model,
      temperature: config.temperature ?? 0.7,
      maxTokens: 2048,
      responseFormat: mode === 'TAGS' ? 'json' : 'text',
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
  return generateTheoryImage(theory, language, customPrompt);
}
