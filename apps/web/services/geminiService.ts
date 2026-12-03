
import {
  GoogleGenAI, HarmCategory, HarmBlockThreshold, Schema, ThinkingLevel, Type, Chat, type LiveServerMessage, Modality
} from "@google/genai";
import {
  Theory, TheoryDetail, Language, SatireResponse, GroundingChunk, MediaItem, MediaAnalysisResponse, SatireOptions
} from '../types';
import {
  DEFAULT_MODELS, GEMINI_IMAGE_MODEL, GEMINI_LIVE_MODEL, acceptsEffort, effortFor, resolveModel,
} from '../config/aiModels';
import { assertComplete, type GeminiEnd } from './providerMessages';
import { dbService } from './dbService';
import { secureApiKeyService } from './secureApiKeyService';
import { guardPromptInput } from './aiGuardService';
import { checkRateLimit, trackCost } from './aiCostService';
import { validateMediaAnalysis, validateSatireResponse, validateEnhanceTags, validateEnhanceText, validateChatResponse } from './aiValidationSchemas';
import { normalizeSources, retrievedSources } from '@/utils/sourceAttribution';
import { toTheoryDetail } from './analysisResult';
import {
  chatInstruction, chatMessage, enhancePrompt, imagePrompt, liveInstruction, mediaPrompt, satirePrompt, theoryPrompt,
} from './prompts';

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

/** The API version that the models of `config/aiModels.ts` and the Live API need. */
export const GEMINI_API_VERSION = 'v1beta';

const getAiClient = async () => {
  const apiKey = await secureApiKeyService.getApiKey();
  if (!apiKey) {
    throw new Error("MISSING_GEMINI_API_KEY: Please add your Gemini API key in Settings > Privacy.");
  }
  // SDK 3 defaults to v1, where the Live API and preview models are missing (changelog of 3.0.0, 2026-11-06).
  return new GoogleGenAI({ apiKey, apiVersion: GEMINI_API_VERSION });
};

const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  { category: HarmCategory.HARM_CATEGORY_CIVIC_INTEGRITY, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
];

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

    const prompt = theoryPrompt(theory, language, 'retrievalOn');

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
    trackCost({ provider: 'gemini', model, input: prompt, output: responseText, endpoint: 'analyzeTheory' });

    const groundingChunks = (response.candidates?.[0]?.groundingMetadata?.groundingChunks as unknown as GroundingChunk[]) || [];
    const sources = retrievedSources(groundingChunks.map(chunk => chunk.web ?? {}));
    const result = toTheoryDetail(theory, { text: responseText, provider: 'gemini', model, sources });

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
    if (import.meta.env.DEV) console.error("Gemini Analysis Error:", error);
    throw withModelCause(error);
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
    const prompt = enhancePrompt(mode, { title: currentTitle, draft: currentDesc }, language);
    const schema: Schema | undefined = mode === 'TAGS'
        ? { type: Type.OBJECT, properties: { tags: { type: Type.ARRAY, items: { type: Type.STRING } } }, required: ["tags"] }
        : undefined;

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
    trackCost({ provider: 'gemini', model: DEFAULT_MODELS.gemini, input: prompt, output: responseText, endpoint: `enhance-${mode}` });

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

    const prompt = mediaPrompt(item, language);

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
    trackCost({ provider: 'gemini', model, input: prompt, output: responseText, endpoint: 'analyzeMedia' });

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

const SATIRE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    content: { type: Type.STRING },
  },
  required: ["title", "content"],
};

export const generateSatireTheory = async (
  language: Language,
  options?: SatireOptions,
  signal?: AbortSignal,
): Promise<SatireResponse> => {
  if (signal?.aborted) {
    throw new DOMException('The operation was aborted.', 'AbortError');
  }
  try {
    rateLimiter.check();
    const ai = await getAiClient();
    const prompt = satirePrompt(language, options);
    const response = await ai.models.generateContent({
      model: DEFAULT_MODELS.gemini,
      contents: prompt,
      config: {
        safetySettings: SAFETY_SETTINGS,
        responseMimeType: "application/json",
        responseSchema: SATIRE_SCHEMA,
        abortSignal: signal,
      },
    });
    assertComplete(response);
    const responseText = response.text ?? '{}';
    trackCost({ provider: 'gemini', model: DEFAULT_MODELS.gemini, input: prompt, output: responseText, endpoint: 'generateSatire' });
    return validateSatireResponse(JSON.parse(responseText));
  } catch (error) {
    throw withModelCause(error);
  }
};

export const generateTheoryImage = async (theory: Theory, language: Language, customPrompt?: string): Promise<string | null> => {
  try {
    rateLimiter.check();
    const ai = await getAiClient();
    const prompt = imagePrompt(theory, language, customPrompt);

    const response = await ai.models.generateContent({
      model: GEMINI_IMAGE_MODEL,
      contents: prompt,
      config: { safetySettings: SAFETY_SETTINGS }
    });

    trackCost({ provider: 'gemini', model: GEMINI_IMAGE_MODEL, input: prompt, output: '(image)', endpoint: 'generateImage' });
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
            systemInstruction: liveInstruction(language, contextBrief)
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
 */
/** Messages alternate, beginning with the user. */
const chatHistory = (history: string[]) => history.map((text, i) =>
    i % 2 === 0 ? { role: 'user', parts: [{ text: chatMessage(text) }] } : { role: 'model', parts: [{ text }] });

interface SkepticSessionInput {
  ai: Awaited<ReturnType<typeof getAiClient>>;
  modelName: string;
  language: Language;
  history: string[];
  thinkingBudget?: number;
  contextBrief?: string;
}

const getOrCreateSkepticSession = ({
  ai,
  modelName,
  language,
  history,
  thinkingBudget,
  contextBrief,
}: SkepticSessionInput) => {
  const thinking = thinkingFor(modelName, thinkingBudget);
  const sessionKey = JSON.stringify([modelName, language, contextBrief ?? '', thinking]);
  if (chatSession && chatSessionKey !== sessionKey) {
    chatSession = null;
  }
  if (!chatSession) {
    chatSessionKey = sessionKey;
    chatSession = ai.chats.create({
      model: modelName,
      config: {
        systemInstruction: chatInstruction(language, contextBrief),
        safetySettings: SAFETY_SETTINGS,
        ...thinking,
      },
      history: chatHistory(history),
    });
  }
  return chatSession;
};

interface SkepticPromptPayload {
  message: string;
  signal?: AbortSignal;
}

const buildSkepticStreamParams = ({ message, signal }: SkepticPromptPayload) =>
  signal
    ? { message: chatMessage(message), config: { abortSignal: signal } }
    : { message: chatMessage(message) };

const logChatInjectionWarning = ({ message }: SkepticPromptPayload) => {
  const guardedMessage = guardPromptInput(message, 4000);
  if (!guardedMessage.safe && import.meta.env.DEV) {
    console.warn('[AI Guard] Chat injection attempt:', guardedMessage.threats);
  }
};

const isAborted = (signal?: AbortSignal): boolean => Boolean(signal?.aborted);

interface SkepticStreamMeta {
  modelName: string;
  message: string;
  signal?: AbortSignal;
}

async function* consumeSkepticStream(
  result: AsyncIterable<GeminiEnd & { text?: string }>,
  { modelName, message, signal }: SkepticStreamMeta,
) {
  let fullResponse = '';
  let end: GeminiEnd = {};
  for await (const chunk of result) {
    if (isAborted(signal)) return;
    end = chunk;
    if (!chunk.text) continue;
    fullResponse += chunk.text;
    yield validateChatResponse(chunk.text);
  }
  if (isAborted(signal)) return;
  trackCost({ provider: 'gemini', model: modelName, input: message, output: fullResponse, endpoint: 'chat' });
  assertComplete(end);
}

export const streamChatWithSkeptic = async function* (
  history: string[],
  message: string,
  language: Language,
  configOverride?: AIConfig,
  contextBrief?: string,
  signal?: AbortSignal
) {
  const payload: SkepticPromptPayload = { message, signal };
  logChatInjectionWarning(payload);
  const { model, thinkingBudget } = configOverride ?? {};

  try {
    const ai = await getAiClient();
    const modelName = resolveModel('gemini', model);
    const session = getOrCreateSkepticSession({
      ai,
      modelName,
      language,
      history,
      thinkingBudget,
      contextBrief,
    });
    const result = await session.sendMessageStream(buildSkepticStreamParams(payload));
    yield* consumeSkepticStream(result, { modelName, message, signal });
  } catch (error) {
    if (isAborted(signal)) return;
    if (import.meta.env.DEV) console.error("Stream Error:", error);
    throw withModelCause(error);
  }
};

export const resetChatSession = () => {
    chatSession = null;
    chatSessionKey = null;
};
