
import {
  GoogleGenAI, type GenerateContentConfig, type GenerateContentParameters, type GenerateContentResponse, HarmCategory, HarmBlockThreshold, Schema, ThinkingLevel, Type, Chat, type LiveServerMessage, type LiveSendRealtimeInputParameters, Modality
} from "@google/genai";
import {
  Theory, TheoryDetail, Language, SatireResponse, GroundingChunk, MediaItem, MediaAnalysisResponse, SatireOptions
} from '../types';
import {
  DEFAULT_MODELS, GEMINI_IMAGE_MODEL, GEMINI_LIVE_MODEL, acceptsEffort, effortFor, resolveModel,
} from '../config/aiModels';
import { assertComplete, finalImage, providerCause, type GeminiEnd } from './providerMessages';
import { dbService } from './dbService';
import { secureApiKeyService } from './secureApiKeyService';
import { guardPromptInput } from './aiGuardService';
import { checkRateLimit, trackCost } from './aiCostService';
import { validateMediaAnalysis, validateSatireResponse, validateEnhanceTags, validateEnhanceText, validateChatResponse } from './aiValidationSchemas';
import { retrievedSources } from '@/utils/sourceAttribution';
import { toTheoryDetail } from './analysisResult';
import {
  chatInstruction, chatMessage, enhancePrompt, imagePrompt, liveInstruction, mediaPrompt, satirePrompt, theoryPrompt,
} from './prompts';

import { requireProvider, type ExecutionTarget } from './hybrid/executionAccess';

interface AIConfig {
    model?: string;
    thinkingBudget?: number;
    signal?: AbortSignal;
}

const THINKING_LEVELS = { low: ThinkingLevel.LOW, medium: ThinkingLevel.MEDIUM, high: ThinkingLevel.HIGH };

/**
 * Current models document levels instead of a token budget, and ignore temperature, topP and topK.
 * Models that are not in the catalog keep their own default.
 */
const thinkingFor = (model: string, budget?: number) =>
  acceptsEffort(model) ? { thinkingConfig: { thinkingLevel: THINKING_LEVELS[effortFor(budget)] } } : {};

const withCause = (error: unknown): Error => {
  const { status, message } = error as Error & { status?: number };
  const cause = providerCause(status, message);
  return cause ? new Error(`${cause}: ${status ?? 'no status'}`) : (error as Error);
};

/** Google's free quota has no web search, and some models do not support it. */
const lacksSearch = (error: unknown): boolean => {
  const { status, message } = error as Error & { status?: number };
  return status === 429 || (status === 400 && /search|grounding/i.test(message));
};

/** The API version that the models of `config/aiModels.ts` and the Live API need. */
export const GEMINI_API_VERSION = 'v1beta';

const getGeminiKey = async (signal: AbortSignal) => {
  signal.throwIfAborted();
  const apiKey = await secureApiKeyService.getApiKey();
  signal.throwIfAborted();
  if (!apiKey) {
    throw new Error("MISSING_GEMINI_API_KEY: Please add your Gemini API key in Settings > Privacy.");
  }
  return apiKey;
};

const getAiClient = async (signal: AbortSignal) => {
  const apiKey = await getGeminiKey(signal);
  signal.throwIfAborted();
  // SDK 3 defaults to v1, where preview models are missing.
  return new GoogleGenAI({ apiKey, apiVersion: GEMINI_API_VERSION });
};

/**
 * Google stores the requests of paid projects created since 2026-10-26 unless a request says otherwise, and
 * the request wins over the setting of the project: https://ai.google.dev/gemini-api/docs/logs-datasets
 */
const NOT_STORED = { store: false } as const satisfies GenerateContentConfig;

const generate = (ai: GoogleGenAI, { config, ...request }: GenerateContentParameters) =>
  ai.models.generateContent({ ...request, config: { ...config, ...NOT_STORED } });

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

interface TheoryRequest {
  theory: Theory;
  language: Language;
  model: string;
  signal: AbortSignal;
  thinkingBudget?: number;
}

/** Asks with a search, or without one if the key does not cover it. The result says which of them it was. */
async function askAboutTheory(ai: GoogleGenAI, { theory, language, model, signal, thinkingBudget }: TheoryRequest) {
  const ask = async (retrieval: 'retrievalOn' | 'retrievalOff', search: Pick<GenerateContentConfig, 'tools'>) => {
    const prompt = theoryPrompt(theory, language, retrieval);
    const response = await generate(ai, {
      model,
      contents: prompt,
      config: { abortSignal: signal, safetySettings: SAFETY_SETTINGS, ...search, ...thinkingFor(model, thinkingBudget) },
    });
    return { prompt, response };
  };

  try {
    return await ask('retrievalOn', { tools: [{ googleSearch: {} }] });
  } catch (error) {
    signal.throwIfAborted();
    if (!lacksSearch(error)) throw error;
    // The first request was refused, so nothing is made twice.
    return ask('retrievalOff', {});
  }
}

const searchResults = ({ candidates }: GenerateContentResponse) => {
  const chunks = (candidates?.[0]?.groundingMetadata?.groundingChunks as unknown as GroundingChunk[]) || [];
  return retrievedSources(chunks.map(chunk => chunk.web ?? {}));
};

/**
 * Analyzes a theory using Google Search Grounding & Thinking Models.
 */
export const analyzeTheoryWithGemini = async (theory: Theory, language: Language, configOverride?: AIConfig): Promise<TheoryDetail> => {
  const signal = requireProvider('analyzeTheory', { provider: 'gemini', signal: configOverride?.signal });
  try {
    rateLimiter.check();
    const ai = await getAiClient(signal);
    const model = resolveModel('gemini', configOverride?.model);

    const { prompt, response } = await askAboutTheory(ai, { theory, language, model, signal, thinkingBudget: configOverride?.thinkingBudget });

    signal.throwIfAborted();
    assertComplete(response);
    const responseText = response.text || "{}";

    // Track cost
    trackCost({ provider: 'gemini', model, input: prompt, output: responseText, endpoint: 'analyzeTheory' });

    const result = toTheoryDetail(theory, { text: responseText, provider: 'gemini', model, sources: searchResults(response) });

    return result;

  } catch (error) {
    if (import.meta.env.DEV) console.error("Gemini Analysis Error:", error);
    throw withCause(error);
  }
};

export const enhanceTheoryContent = async (
    currentTitle: string, 
    currentDesc: string, 
    mode: 'EXPAND' | 'RED_TEAM' | 'TAGS', 
    language: Language,
    callerSignal?: AbortSignal,
): Promise<string | string[]> => {
    const signal = requireProvider('enhanceTheory', { provider: 'gemini', signal: callerSignal });
    rateLimiter.check();
    const ai = await getAiClient(signal);
    const prompt = enhancePrompt(mode, { title: currentTitle, draft: currentDesc }, language);
    const schema: Schema | undefined = mode === 'TAGS'
        ? { type: Type.OBJECT, properties: { tags: { type: Type.ARRAY, items: { type: Type.STRING } } }, required: ["tags"] }
        : undefined;

    const response = await generate(ai, {
        model: DEFAULT_MODELS.gemini,
        contents: prompt,
        config: {
            responseMimeType: schema ? "application/json" : "text/plain",
            responseSchema: schema,
            abortSignal: signal
        }
    }).catch((error: unknown) => {
        throw withCause(error);
    });

    signal.throwIfAborted();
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
  const signal = requireProvider('analyzeMedia', { provider: 'gemini', signal: configOverride?.signal });

  try {
    rateLimiter.check();
    const ai = await getAiClient(signal);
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

    const response = await generate(ai, {
      model: model,
      contents: prompt,
      config: { 
        safetySettings: SAFETY_SETTINGS,
        responseMimeType: "application/json",
        responseSchema: schema,
        abortSignal: signal,
        ...thinkingFor(model, configOverride?.thinkingBudget)
      }
    });

    signal.throwIfAborted();
    assertComplete(response);
    const responseText = response.text || '{}';
    trackCost({ provider: 'gemini', model, input: prompt, output: responseText, endpoint: 'analyzeMedia' });

    // Validate with Zod + sanitize with DOMPurify
    const rawData = validateMediaAnalysis(JSON.parse(responseText));

    await dbService.saveMediaAnalysis({
        id: item.id,
        title: item.title,
        timestamp: Date.now(),
        data: rawData,
        language,
        mediaType: item.type
    }, signal).catch((err) => {
        if (import.meta.env.DEV) console.error(err);
    });

    signal.throwIfAborted();
    return rawData;

  } catch (error) {
    if (import.meta.env.DEV) {
        console.error("Media Analysis Error", error);
    }
    throw withCause(error);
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
  callerSignal?: AbortSignal,
): Promise<SatireResponse> => {
  const signal = requireProvider('generateSatire', { provider: 'gemini', signal: callerSignal });
  try {
    rateLimiter.check();
    const ai = await getAiClient(signal);
    const prompt = satirePrompt(language, options);
    const response = await generate(ai, {
      model: DEFAULT_MODELS.gemini,
      contents: prompt,
      config: {
        safetySettings: SAFETY_SETTINGS,
        responseMimeType: "application/json",
        responseSchema: SATIRE_SCHEMA,
        abortSignal: signal,
      },
    });
    signal.throwIfAborted();
    assertComplete(response);
    const responseText = response.text ?? '{}';
    trackCost({ provider: 'gemini', model: DEFAULT_MODELS.gemini, input: prompt, output: responseText, endpoint: 'generateSatire' });
    return validateSatireResponse(JSON.parse(responseText));
  } catch (error) {
    throw withCause(error);
  }
};

export const generateTheoryImage = async (theory: Theory, language: Language, customPrompt?: string, callerSignal?: AbortSignal): Promise<string | null> => {
  const signal = requireProvider('generateImage', { provider: 'gemini', signal: callerSignal });
  try {
    rateLimiter.check();
    const ai = await getAiClient(signal);
    const prompt = imagePrompt(theory, language, customPrompt);

    const response = await generate(ai, {
      model: GEMINI_IMAGE_MODEL,
      contents: prompt,
      config: { safetySettings: SAFETY_SETTINGS, abortSignal: signal }
    });

    signal.throwIfAborted();
    trackCost({ provider: 'gemini', model: GEMINI_IMAGE_MODEL, input: prompt, output: '(image)', endpoint: 'generateImage' });
    assertComplete(response);

    return finalImage(response.candidates?.[0]?.content?.parts);
  } catch (error) {
    if (import.meta.env.DEV) {
        console.error("Image Gen Error:", error);
    }
    throw withCause(error);
  }
};

// --- LIVE API IMPLEMENTATION ---

interface GeminiLiveSession {
  sendRealtimeInput(params: LiveSendRealtimeInputParameters): void;
  close(): void;
}

/** Own the browser socket so a policy change can close it even before Gemini acknowledges setup. */
export const connectLiveSession = async (
  onAudioData: (base64: string) => void,
  /** With the code of a cause that the user can act on, if Google named one. */
  onClose: (cause?: string) => void,
  language: Language,
  contextBrief?: string,
  target: ExecutionTarget = { provider: 'gemini' },
): Promise<GeminiLiveSession> => {
  const signal = requireProvider('liveAudioSession', target);
  const key = await getGeminiKey(signal);
  signal.throwIfAborted();
  const url = new URL(`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.${GEMINI_API_VERSION}.GenerativeService.BidiGenerateContent`);
  url.searchParams.set('key', key);
  const socket = new WebSocket(url);
  socket.binaryType = 'arraybuffer';

  return new Promise((resolve, reject) => {
    let connected = false;
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
      if (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN) socket.close();
    };
    const fail = (reason = '') => {
      if (closed) return;
      close();
      const cause = providerCause(undefined, reason);
      if (connected) onClose(cause);
      else reject(new Error(cause ?? 'LIVE_CONNECTION_FAILED'));
    };
    const abort = () => {
      close();
      reject(signal.reason);
    };
    const send = (payload: unknown) => {
      if (closed || socket.readyState !== WebSocket.OPEN) return;
      socket.send(JSON.stringify(payload));
    };
    const timeout = setTimeout(() => fail(), 15000);
    signal.addEventListener('abort', abort, { once: true });
    socket.onopen = () => send({
      setup: {
        model: `models/${GEMINI_LIVE_MODEL}`,
        generationConfig: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
        },
        systemInstruction: { parts: [{ text: liveInstruction(language, contextBrief) }] },
      },
    });
    socket.onmessage = ({ data }) => {
      if (closed || signal.aborted) return;
      try {
        const text = typeof data === 'string' ? data : new TextDecoder().decode(data as ArrayBuffer);
        const message = JSON.parse(text) as LiveServerMessage;
        if (message.setupComplete && !connected) {
          connected = true;
          clearTimeout(timeout);
          resolve({ sendRealtimeInput: (realtimeInput) => send({ realtimeInput }), close });
        }
        if (!connected) return;
        for (const part of message.serverContent?.modelTurn?.parts ?? []) {
          if (part.inlineData?.data) onAudioData(part.inlineData.data);
        }
      } catch {
        fail();
      }
    };
    // An error event names no cause, and a close event always follows it.
    socket.onclose = ({ reason }) => fail(reason);
  });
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
  const config: GenerateContentConfig = {
    systemInstruction: chatInstruction(language, contextBrief),
    safetySettings: SAFETY_SETTINGS,
    ...thinkingFor(modelName, thinkingBudget),
    ...NOT_STORED,
  };
  const sessionKey = JSON.stringify([modelName, language, contextBrief ?? '', config.thinkingConfig]);
  if (chatSession && chatSessionKey !== sessionKey) {
    chatSession = null;
  }
  if (!chatSession) {
    chatSessionKey = sessionKey;
    chatSession = ai.chats.create({
      model: modelName,
      config,
      history: chatHistory(history),
    });
  }
  return { session: chatSession, config };
};

interface SkepticPromptPayload {
  message: string;
  signal?: AbortSignal;
}

/** The SDK replaces the settings of the chat with those of a message, so every message needs all of them. */
const buildSkepticStreamParams = ({ message, signal }: SkepticPromptPayload, config: GenerateContentConfig) => ({
  message: chatMessage(message),
  config: { ...config, abortSignal: signal },
});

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
  callerSignal?: AbortSignal
) {
  const signal = requireProvider('debunkChat', { provider: 'gemini', signal: callerSignal });
  signal.addEventListener('abort', resetChatSession, { once: true });
  const payload: SkepticPromptPayload = { message, signal };
  logChatInjectionWarning(payload);
  const { model, thinkingBudget } = configOverride ?? {};

  try {
    const ai = await getAiClient(signal);
    const modelName = resolveModel('gemini', model);
    const { session, config } = getOrCreateSkepticSession({
      ai,
      modelName,
      language,
      history,
      thinkingBudget,
      contextBrief,
    });
    const result = await session.sendMessageStream(buildSkepticStreamParams(payload, config));
    yield* consumeSkepticStream(result, { modelName, message, signal });
  } catch (error) {
    if (isAborted(signal)) return;
    if (import.meta.env.DEV) console.error("Stream Error:", error);
    throw withCause(error);
  } finally {
    signal.removeEventListener('abort', resetChatSession);
  }
};

export const resetChatSession = () => {
    chatSession = null;
    chatSessionKey = null;
};
