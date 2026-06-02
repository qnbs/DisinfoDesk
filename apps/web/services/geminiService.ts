
import {
  GoogleGenAI, HarmCategory, HarmBlockThreshold, Schema, Type, Chat, type LiveServerMessage, Modality
} from "@google/genai";
// LiveSession type is not exported in current SDK; define locally
type _LiveSession = { sendRealtimeInput: (data: unknown[]) => void; close: () => void };
import {
  Theory, TheoryDetail, Language, SatireResponse, SourceItem, GroundingChunk, MediaItem, MediaAnalysisResponse, SatireOptions, RawTheoryAnalysisJSON
} from '../types';
import { dbService } from './dbService';
import { secureApiKeyService } from './secureApiKeyService';
import { guardPromptInput, sanitizeAIOutput, wrapUserContent } from './aiGuardService';
import { checkRateLimit, trackCost } from './aiCostService';
import { validateTheoryAnalysis, validateMediaAnalysis, validateSatireResponse, validateEnhanceTags, validateEnhanceText, validateChatResponse } from './aiValidationSchemas';
import { analyzeTheoryLocally, generateSatireLocally, chatLocally } from './localFallbackService';
import {
  buildDrVeritasLiveInstruction,
  buildDrVeritasSystemInstruction,
  promptLangLabel,
  translate,
} from '../i18n/translate';

interface AIConfig {
    model?: string;
    temperature?: number;
    thinkingBudget?: number;
    forceRefresh?: boolean;
}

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
      if (cached && cached.language === language) return cached.data;
    } catch { /* ignore cache errors */ }
  }

  try {
    rateLimiter.check();
    const ai = await getAiClient();
    const model = configOverride?.model || 'gemini-3.1-flash'; 
    const isThinkingModel = model.includes('3.1') || model.includes('3-pro');
    
    const thinkingConfig = isThinkingModel 
        ? { thinkingConfig: { thinkingBudget: configOverride?.thinkingBudget || 1024 } }
        : {};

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
        temperature: configOverride?.temperature ?? 0.4,
        safetySettings: SAFETY_SETTINGS,
        ...thinkingConfig
      }
    });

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
    const groundedSources: SourceItem[] = groundingChunks
      .filter(chunk => chunk.web?.uri && chunk.web?.title)
      .map(chunk => ({
        title: chunk.web!.title!,
        url: chunk.web!.uri!,
        sourceType: 'WEB'
      }));

    if (rawData.sources && Array.isArray(rawData.sources)) {
        rawData.sources.forEach((s) => {
            const title = typeof s === 'string' ? s : s.title;
            if (title && !groundedSources.some(gs => gs.title === title)) {
               groundedSources.push({ title: title, sourceType: 'ACADEMIC' });
            }
        });
    }

    const result: TheoryDetail = {
      ...theory,
      fullDescription: flattenToString(rawData.fullDescription) || "No data.",
      originStory: flattenToString(rawData.originStory) || "-",
      debunking: flattenToString(rawData.debunking) || "-",
      scientificConsensus: flattenToString(rawData.scientificConsensus) || "-",
      sources: groundedSources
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
    const err = error as Error;
    if (err.message?.includes('MISSING_GEMINI_API_KEY') || err.message?.includes('RATE_LIMIT')) {
      throw error; // Don't fallback for config errors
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
        sources: localResult.sources.map(s => ({ title: s, sourceType: 'LOCAL' as const })),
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
        model: 'gemini-3.1-flash',
        contents: prompt,
        config: {
            temperature: 0.7,
            responseMimeType: schema ? "application/json" : "text/plain",
            responseSchema: schema
        }
    });

    const responseText = response.text || "";
    trackCost('gemini', 'gemini-3.1-flash', prompt, responseText, `enhance-${mode}`);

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
    const model = configOverride?.model || 'gemini-3.1-pro';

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
        temperature: 0.5,
        safetySettings: SAFETY_SETTINGS,
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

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
    throw error;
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
      model: 'gemini-3.1-flash',
      contents: prompt,
      config: { 
          temperature: 0.8 + (level / 500), 
          safetySettings: SAFETY_SETTINGS,
          responseMimeType: "application/json",
          responseSchema: schema
      }
    });
    
    const responseText = response.text || '{}';
    trackCost('gemini', 'gemini-3.1-flash', prompt, responseText, 'generateSatire');
    return validateSatireResponse(JSON.parse(responseText));
  } catch (error) {
    const err = error as Error;
    if (err.message?.includes('MISSING_GEMINI_API_KEY') || err.message?.includes('RATE_LIMIT')) {
      throw error;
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
      model: 'gemini-3.1-flash-image',
      contents: prompt,
      config: { safetySettings: SAFETY_SETTINGS }
    });

    trackCost('gemini', 'gemini-3.1-flash-image', prompt, '(image)', 'generateImage');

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
    throw error;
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
        model: 'gemini-3.1-flash-native-audio-preview',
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
let currentChatModel: string | null = null;
let currentChatContext: string | null = null;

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
    const modelName = configOverride?.model || 'gemini-3.1-flash';
    
    const isThinkingModel = modelName.includes('3.1') || modelName.includes('3-pro');
    const thinkingConfig = isThinkingModel 
        ? { thinkingConfig: { thinkingBudget: configOverride?.thinkingBudget || 1024 } } 
        : {};

    const systemInstruction = buildDrVeritasSystemInstruction(language, contextBrief);

    if (chatSession && currentChatModel !== modelName) {
        chatSession = null;
    }

    if (chatSession && currentChatContext !== (contextBrief || null)) {
      chatSession = null;
    }

    if (!chatSession) {
        currentChatModel = modelName;
      currentChatContext = contextBrief || null;
        const historyContent = history.map((msg, i) => ({
            role: i % 2 === 0 ? 'user' : 'model',
            parts: [{ text: msg }],
        }));

        chatSession = ai.chats.create({
            model: modelName,
            config: { 
                systemInstruction: systemInstruction,
                temperature: configOverride?.temperature ?? 0.7,
                safetySettings: SAFETY_SETTINGS,
                ...thinkingConfig
            },
            history: historyContent
        });
    }

    const result = await chatSession.sendMessageStream({ message: guardedMessage.sanitized });
    let fullResponse = '';
    for await (const chunk of result) {
        const sanitizedChunk = validateChatResponse(chunk.text);
        fullResponse += chunk.text || '';
        yield sanitizedChunk;
    }
    trackCost('gemini', configOverride?.model || 'gemini-3.1-flash', message, fullResponse, 'chat');
  } catch (error) {
    const err = error as Error;
    if (err.message?.includes('MISSING_GEMINI_API_KEY') || err.message?.includes('RATE_LIMIT')) {
      throw error;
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
    currentChatModel = null;
  currentChatContext = null;
};
