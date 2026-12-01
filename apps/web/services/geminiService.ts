
import {
  GoogleGenAI, HarmCategory, HarmBlockThreshold, Schema, ThinkingLevel, Type, Chat, type LiveServerMessage, Modality
} from "@google/genai";
import {
  Theory, TheoryDetail, Language, SatireResponse, GroundingChunk, MediaItem, MediaAnalysisResponse, SatireOptions, RawTheoryAnalysisJSON
} from '../types';
import {
  DEFAULT_MODELS, GEMINI_IMAGE_MODEL, GEMINI_LIVE_MODEL, acceptsEffort, effortFor, resolveModel,
} from '../config/aiModels';
import { mustBeReported } from '../utils/providerErrors';
import { assertComplete, type GeminiEnd } from './providerMessages';
import { dbService } from './dbService';
import { secureApiKeyService } from './secureApiKeyService';
import { guardPromptInput, sanitizeAIOutput, wrapUserContent } from './aiGuardService';
import { checkRateLimit, trackCost } from './aiCostService';
import { validateTheoryAnalysis, validateMediaAnalysis, validateSatireResponse, validateEnhanceTags, validateEnhanceText, validateChatResponse } from './aiValidationSchemas';
import { analyzeTheoryLocally, generateSatireLocally, chatLocally } from './localFallbackService';
import { noticeSources, normalizeSources, retrievedSources, suggestedSources } from '@/utils/sourceAttribution';
import {
  buildDrVeritasLiveInstruction,
  buildDrVeritasSystemInstruction,
  promptLangLabel,
  translate,
} from '../i18n/translate';

interface AIConfig {
    model?: string;
    thinkingBudget?: number;
    forceRefresh?: boolean;
}

const THINKING_LEVELS = { low: ThinkingLevel.LOW, medium: ThinkingLevel.MEDIUM, high: ThinkingLevel.HIGH };

/**
 * Current models document levels instead of a token budget, and ignore temperature, topP and topK.
 * Models that are not in the catalog keep their own default.
 */
const thinkingFor = (model: string, budget?: number) =>
  acceptsEffort(model) ? { thinkingConfig: { thinkingLevel: THINKING_LEVELS[effortFor(budget)] } } : {};

const withModelCause = (error: unknown) =>
  (error as { status?: number }).status === 404 ? new Error('PROVIDER_MODEL_NOT_FOUND') : (error as Error);

const getAiClient = async () => {
  const apiKey = await secureApiKeyService.getApiKey();
  if (!apiKey) {
    throw new Error("MISSING_GEMINI_API_KEY: Please add your Gemini API key in Settings > Privacy.");
  }
  return new GoogleGenAI({ apiKey });
};

// Robust helper for Theory Analysis (where Schema is not allowed due to Search)
const cleanJsonOutput = (text: string): string => {
  if (!text) return "{}";
  
  // 1. Remove Markdown code blocks if present (```json ... ```)
  let cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  
  // 2. Find the first '{' and last '}' to strip preamble/postscript
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace >= firstBrace) {
      cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }

  // 3. Remove control characters that break JSON.parse
  // Also handles potentially escaped newlines that confuse the parser
  // eslint-disable-next-line no-control-regex -- Intentionally remove control chars for JSON safety
  cleaned = cleaned.replace(/[\x00-\x1F\x7F-\x9F]/g, "");
  
  return cleaned;
};

// Helper to flatten response objects into displayable strings
const flattenToString = (val: unknown): string => {
  if (val === undefined || val === null) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) return val.map(item => flattenToString(item)).join('\n\n');
  if (typeof val === 'object') {
    return Object.entries(val as Record<string, unknown>).map(([k, v]) => {
      const readableKey = k.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
      return `**${readableKey}**: ${flattenToString(v)}`;
    }).join('\n\n');
  }
  return String(val);
};

const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  { category: HarmCategory.HARM_CATEGORY_CIVIC_INTEGRITY, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
];

/**
 * Sanitize user-controlled text before embedding in AI prompts.
 * Delegates to aiGuardService for prompt injection detection + neutralization.
 */
const sanitizePromptInput = (input: string, maxLength = 500): string => {
  if (!input) return '';
  const guarded = guardPromptInput(input, maxLength);
  if (!guarded.safe && import.meta.env.DEV) {
    console.warn('[AI Guard] Prompt injection detected:', guarded.threats);
  }
  return guarded.sanitized;
};

/**
 * Check rate limits via the centralized cost service.
 * Replaces the old inline rate limiter.
 */
const rateLimiter = {
  check(): void {
    checkRateLimit('gemini');
  }
};

/**
 * Analyzes a theory using Google Search Grounding & Thinking Models.
 * Falls back to local Transformers.js if API is unavailable.
 */
export const analyzeTheoryWithGemini = async (theory: Theory, language: Language, configOverride?: AIConfig): Promise<TheoryDetail> => {
  if (!configOverride?.forceRefresh) {
    try {
      const cached = await dbService.getAnalysis(theory.id);
      if (cached && cached.language === language) {
        return { ...cached.data, sources: normalizeSources(cached.data.sources) };
      }
    } catch { /* ignore cache errors */ }
  }

  try {
    rateLimiter.check();
    const ai = await getAiClient();
    const model = resolveModel('gemini', configOverride?.model);

    const prompt = translate(
      'services.prompts.analyzeTheoryGemini',
      {
        title: wrapUserContent('TITLE', theory.title, 200),
        desc: wrapUserContent('DESC', theory.shortDescription, 500),
        langLabel: promptLangLabel(language),
      },
      language,
    );

    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        safetySettings: SAFETY_SETTINGS,
        ...thinkingFor(model, configOverride?.thinkingBudget)
      }
    });

    assertComplete(response);
    const responseText = response.text || "{}";

    // Track cost
    trackCost('gemini', model, prompt, responseText, 'analyzeTheory');

    const text = cleanJsonOutput(responseText);
    let rawData: RawTheoryAnalysisJSON;
    
    try {
        const parsed = JSON.parse(text);
        // Validate with Zod + sanitize with DOMPurify
        const validated = validateTheoryAnalysis(parsed);
        rawData = validated;
    } catch {
        if (import.meta.env.DEV) {
            console.error("JSON Parse Error on:", text);
        }
        rawData = {
            fullDescription: sanitizeAIOutput(responseText) || "Analysis format error. Raw output received.",
            originStory: "Data parsing failed.",
            debunking: "Check source logs.",
            scientificConsensus: "Unknown",
            sources: []
        };
    }

    const groundingChunks = (response.candidates?.[0]?.groundingMetadata?.groundingChunks as unknown as GroundingChunk[]) || [];
    const retrieved = retrievedSources(groundingChunks.map(chunk => chunk.web ?? {}));
    const suggested = suggestedSources(rawData.sources, retrieved.map(s => s.title));

    const result: TheoryDetail = {
      ...theory,
      fullDescription: flattenToString(rawData.fullDescription) || "No data.",
      originStory: flattenToString(rawData.originStory) || "-",
      debunking: flattenToString(rawData.debunking) || "-",
      scientificConsensus: flattenToString(rawData.scientificConsensus) || "-",
      sources: [...retrieved, ...suggested]
    };

    dbService.saveAnalysis({
      id: theory.id,
      title: theory.title,
      timestamp: Date.now(),
      data: result,
      language
    }).catch((err) => {
        if (import.meta.env.DEV) console.error(err);
    });

    return result;

  } catch (error) {
    // Local fallback when API fails
    const err = withModelCause(error);
    if (mustBeReported(err)) {
      throw err; // Don't fallback for config errors
    }
    
    if (import.meta.env.DEV) {
        console.error("Gemini Analysis Error, trying local fallback:", error);
    }
    
    try {
      const localResult = await analyzeTheoryLocally(theory.title, theory.shortDescription, language);
      trackCost('local', 'local-fallback', theory.title, localResult.fullDescription, 'analyzeTheory-fallback');
      return {
        ...theory,
        fullDescription: sanitizeAIOutput(localResult.fullDescription),
        originStory: sanitizeAIOutput(localResult.originStory),
        debunking: sanitizeAIOutput(localResult.debunking),
        scientificConsensus: sanitizeAIOutput(localResult.scientificConsensus),
        sources: noticeSources(localResult.sources),
      };
    } catch {
      // If even local fallback fails, throw original error
      throw error;
    }
  }
};

export const enhanceTheoryContent = async (
    currentTitle: string, 
    currentDesc: string, 
    mode: 'EXPAND' | 'RED_TEAM' | 'TAGS', 
    language: Language
): Promise<string | string[]> => {
    rateLimiter.check();
    const ai = await getAiClient();
    const langLabel = promptLangLabel(language);

    let prompt = "";
    let schema: Schema | undefined;

    if (mode === 'EXPAND') {
        prompt = translate('services.prompts.enhanceExpand', {
          title: wrapUserContent('TITLE', currentTitle, 200),
          draft: wrapUserContent('DRAFT', currentDesc, 2000),
          langLabel,
        }, language);
    } else if (mode === 'RED_TEAM') {
        prompt = translate('services.prompts.enhanceRedTeam', {
          theory: wrapUserContent('THEORY', `${currentTitle} - ${currentDesc}`, 2200),
          langLabel,
        }, language);
    } else if (mode === 'TAGS') {
        prompt = translate('services.prompts.enhanceTags', {
          theory: wrapUserContent('THEORY', `${currentTitle} - ${currentDesc}`, 2200),
          langLabel,
        }, language);
        
        schema = {
            type: Type.OBJECT,
            properties: {
                tags: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["tags"]
        };
    }

    const response = await ai.models.generateContent({
        model: DEFAULT_MODELS.gemini,
        contents: prompt,
        config: {
            responseMimeType: schema ? "application/json" : "text/plain",
            responseSchema: schema
        }
    }).catch((error: unknown) => {
        throw withModelCause(error);
    });

    assertComplete(response);
    const responseText = response.text || "";
    trackCost('gemini', DEFAULT_MODELS.gemini, prompt, responseText, `enhance-${mode}`);

    if (mode === 'TAGS') {
        try {
            const json = JSON.parse(responseText);
            return validateEnhanceTags(json);
        } catch { return []; }
    }

    return validateEnhanceText(responseText);
};

export const analyzeMediaWithGemini = async (item: MediaItem, language: Language, configOverride?: AIConfig): Promise<MediaAnalysisResponse> => {
  if (!configOverride?.forceRefresh) {
    try {
      const cached = await dbService.getMediaAnalysis(item.id);
      if (cached && cached.language === language) return cached.data;
    } catch { /* ignore */ }
  }

  try {
    rateLimiter.check();
    const ai = await getAiClient();
    const model = resolveModel('gemini', configOverride?.model);

    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        plotSummary: { type: Type.STRING },
        hiddenSymbolism: { type: Type.STRING },
        predictiveProgramming: { type: Type.STRING },
        realWorldParallels: { type: Type.STRING },
      },
      required: ["plotSummary", "hiddenSymbolism", "predictiveProgramming", "realWorldParallels"],
    };

    const prompt = translate('services.prompts.mediaAnalyze', {
      title: wrapUserContent('MEDIA', item.title, 200),
      type: sanitizePromptInput(item.type, 50),
      year: String(item.year),
      langLabel: promptLangLabel(language),
    }, language);

    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: { 
        safetySettings: SAFETY_SETTINGS,
        responseMimeType: "application/json",
        responseSchema: schema,
        ...thinkingFor(model, configOverride?.thinkingBudget)
      }
    });

    assertComplete(response);
    const responseText = response.text || '{}';
    trackCost('gemini', model, prompt, responseText, 'analyzeMedia');

    // Validate with Zod + sanitize with DOMPurify
    const rawData = validateMediaAnalysis(JSON.parse(responseText));

    dbService.saveMediaAnalysis({
        id: item.id,
        title: item.title,
        timestamp: Date.now(),
        data: rawData,
        language,
        mediaType: item.type
    }).catch((err) => {
        if (import.meta.env.DEV) console.error(err);
    });

    return rawData;

  } catch (error) {
    if (import.meta.env.DEV) {
        console.error("Media Analysis Error", error);
    }
    throw withModelCause(error);
  }
};

export const generateSatireTheory = async (language: Language, options?: SatireOptions): Promise<SatireResponse> => {
  try {
    rateLimiter.check();
    const ai = await getAiClient();
    const topic = options?.topic || 'Office Supplies';
    const level = options?.paranoiaLevel || 50;
    const archetype = options?.archetype || 'General';

    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        content: { type: Type.STRING },
      },
      required: ["title", "content"],
    };

    const prompt = translate('services.prompts.satireInvent', {
      topic: wrapUserContent('TOPIC', topic, 200),
      archetype: sanitizePromptInput(archetype, 100),
      level: String(level),
      langLabel: promptLangLabel(language),
    }, language);

    const response = await ai.models.generateContent({
      model: DEFAULT_MODELS.gemini,
      contents: prompt,
      config: {
          safetySettings: SAFETY_SETTINGS,
          responseMimeType: "application/json",
          responseSchema: schema
      }
    });
    
    assertComplete(response);
    const responseText = response.text || '{}';
    trackCost('gemini', DEFAULT_MODELS.gemini, prompt, responseText, 'generateSatire');
    return validateSatireResponse(JSON.parse(responseText));
  } catch (error) {
    const err = withModelCause(error);
    if (mustBeReported(err)) {
      throw err;
    }
    if (import.meta.env.DEV) {
        console.error("Satire Gen Error, trying local fallback:", error);
    }
    // Local fallback for satire
    try {
      const local = await generateSatireLocally(options?.topic || 'Office Supplies', language);
      trackCost('local', 'local-fallback', options?.topic || '', local.content, 'generateSatire-fallback');
      return { title: local.title, content: local.content };
    } catch {
      throw error;
    }
  }
};

export const generateTheoryImage = async (theory: Theory, language: Language, customPrompt?: string): Promise<string | null> => {
  try {
    rateLimiter.check();
    const ai = await getAiClient();
    const prompt = customPrompt
      ? sanitizePromptInput(customPrompt, 1000)
      : translate('services.prompts.theoryImageDefault', {
          title: sanitizePromptInput(theory.title, 200),
        }, language);

    const response = await ai.models.generateContent({
      model: GEMINI_IMAGE_MODEL,
      contents: prompt,
      config: { safetySettings: SAFETY_SETTINGS }
    });

    trackCost('gemini', GEMINI_IMAGE_MODEL, prompt, '(image)', 'generateImage');
    assertComplete(response);

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    if (import.meta.env.DEV) {
        console.error("Image Gen Error:", error);
    }
    throw withModelCause(error);
  }
};

// --- LIVE API IMPLEMENTATION ---

export const connectLiveSession = async (
    onAudioData: (base64: string) => void,
    onClose: () => void,
  language: Language,
  contextBrief?: string
// eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<any> => {
    const ai = await getAiClient();
    
    const config = {
        model: GEMINI_LIVE_MODEL,
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
            },
            systemInstruction: buildDrVeritasLiveInstruction(language, contextBrief)
        }
    };

    const session = await ai.live.connect({
        ...config,
        callbacks: {
            onopen: () => {
                if (import.meta.env.DEV) console.warn('[Live] Session Connected');
            },
            onmessage: (msg: LiveServerMessage) => {
                const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                if (audioData) onAudioData(audioData);
            },
            onclose: () => {
                if (import.meta.env.DEV) console.warn('[Live] Session Closed');
                onClose();
            },
            onerror: (err) => {
                if (import.meta.env.DEV) {
                    console.error('[Live] Error', err);
                }
                onClose();
            }
        }
    });

    return session;
};

// --- AUDIO UTILITIES ---

export const blobToB64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      resolve(base64.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export function base64ToUint8Array(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// --- STANDARD CHAT ---

let chatSession: Chat | null = null; 
let chatSessionKey: string | null = null;

/**
 * Streams chat response. Handles session reset if model changes.
 * Falls back to local Transformers.js if API is unavailable.
 */
export const streamChatWithSkeptic = async function* (
  history: string[],
  message: string,
  language: Language,
  configOverride?: AIConfig,
  contextBrief?: string
) {
  // Guard the user message against prompt injection
  const guardedMessage = guardPromptInput(message, 4000);
  if (!guardedMessage.safe && import.meta.env.DEV) {
    console.warn('[AI Guard] Chat injection attempt:', guardedMessage.threats);
  }

  try {
    const ai = await getAiClient();
    const modelName = resolveModel('gemini', configOverride?.model);

    const systemInstruction = buildDrVeritasSystemInstruction(language, contextBrief);

    // A session keeps its model, context and effort, so a change of one of them needs a new one.
    const thinking = thinkingFor(modelName, configOverride?.thinkingBudget);
    const sessionKey = JSON.stringify([modelName, contextBrief ?? '', thinking]);
    if (chatSession && chatSessionKey !== sessionKey) {
        chatSession = null;
    }

    if (!chatSession) {
        chatSessionKey = sessionKey;
        const historyContent = history.map((msg, i) => ({
            role: i % 2 === 0 ? 'user' : 'model',
            parts: [{ text: msg }],
        }));

        chatSession = ai.chats.create({
            model: modelName,
            config: { 
                systemInstruction: systemInstruction,
                safetySettings: SAFETY_SETTINGS,
                ...thinking
            },
            history: historyContent
        });
    }

    const result = await chatSession.sendMessageStream({ message: guardedMessage.sanitized });
    let fullResponse = '';
    let end: GeminiEnd = {};
    for await (const chunk of result) {
        end = chunk;
        // The last chunk often carries only the reason of the end; its missing text is not a missing answer.
        if (!chunk.text) continue;
        fullResponse += chunk.text;
        yield validateChatResponse(chunk.text);
    }
    trackCost('gemini', modelName, message, fullResponse, 'chat');
    assertComplete(end);
  } catch (error) {
    const err = withModelCause(error);
    if (mustBeReported(err)) {
      throw err;
    }
    if (import.meta.env.DEV) {
        console.error("Stream Error, trying local fallback:", error);
    }
    // Local fallback for chat
    try {
      const local = await chatLocally(guardedMessage.sanitized, language);
      trackCost('local', 'local-fallback', message, local.text, 'chat-fallback');
      yield validateChatResponse(local.text);
    } catch {
      throw error;
    }
  }
};

export const resetChatSession = () => {
    chatSession = null;
    chatSessionKey = null;
};
