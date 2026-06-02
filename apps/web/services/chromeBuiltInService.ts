/**
 * Chrome Built-in AI (Prompt API / Gemini Nano on-device).
 * All browser AI access for this provider lives here — never import @google/genai.
 */
import type { Language } from '../types';
import type {
  LanguageModelAvailability,
  LanguageModelSession,
  LanguageModelStatic,
} from '../types/chrome-ai';
import { guardPromptInput, sanitizeAIOutput } from './aiGuardService';
import { checkRateLimit, trackCost } from './aiCostService';

export type ChromeModelId = 'chrome-gemini-nano' | 'chrome-gemini-nano-multilingual';

export interface ChromeBuiltInCapabilities {
  supported: boolean;
  availability: LanguageModelAvailability | 'no-api';
  statusMessage: string;
  downloadProgress: number | null;
}

export interface ChromeDownloadProgress {
  loaded: number;
  total: number | null;
  percent: number | null;
}

type ProgressListener = (progress: ChromeDownloadProgress) => void;

let activeSession: LanguageModelSession | null = null;
let activeSessionModel: ChromeModelId | null = null;
const progressListeners = new Set<ProgressListener>();

export function subscribeChromeDownloadProgress(listener: ProgressListener): () => void {
  progressListeners.add(listener);
  return () => progressListeners.delete(listener);
}

function notifyProgress(progress: ChromeDownloadProgress): void {
  progressListeners.forEach((fn) => fn(progress));
}

function getLanguageModel(): LanguageModelStatic | null {
  if (typeof globalThis.LanguageModel !== 'undefined') {
    return globalThis.LanguageModel;
  }
  const w = globalThis as typeof globalThis & { LanguageModel?: LanguageModelStatic };
  return w.LanguageModel ?? null;
}

function languageCodes(language: Language, modelId: ChromeModelId): string[] {
  if (modelId === 'chrome-gemini-nano-multilingual') {
    return language === 'de' ? ['de', 'en'] : ['en', 'de'];
  }
  return language === 'de' ? ['de'] : ['en'];
}

function availabilityOptions(language: Language, modelId: ChromeModelId) {
  const langs = languageCodes(language, modelId);
  return {
    expectedInputs: [{ type: 'text' as const, languages: langs }],
    expectedOutputs: [{ type: 'text' as const, languages: langs }],
  };
}

export async function inspectChromeBuiltInCapabilities(
  language: Language = 'en',
  modelId: ChromeModelId = 'chrome-gemini-nano'
): Promise<ChromeBuiltInCapabilities> {
  const lm = getLanguageModel();
  if (!lm) {
    return {
      supported: false,
      availability: 'no-api',
      statusMessage:
        'LanguageModel API not found. Use Chrome 138+ on desktop with Prompt API enabled (chrome://flags/#prompt-api-for-gemini-nano).',
      downloadProgress: null,
    };
  }

  try {
    const availability = await lm.availability(availabilityOptions(language, modelId));
    const statusMessage =
      availability === 'available'
        ? 'Chrome Built-in AI is ready.'
        : availability === 'downloadable' || availability === 'downloading'
          ? 'Model download required — select this provider and send a message to start download.'
          : 'Gemini Nano is unavailable on this device or browser build.';

    return {
      supported: true,
      availability,
      statusMessage,
      downloadProgress: null,
    };
  } catch {
    return {
      supported: true,
      availability: 'unavailable',
      statusMessage: 'Could not query LanguageModel availability.',
      downloadProgress: null,
    };
  }
}

export async function testChromeBuiltInConnection(
  language: Language = 'en'
): Promise<{ ok: boolean; error?: string }> {
  const caps = await inspectChromeBuiltInCapabilities(language);
  if (!caps.supported) return { ok: false, error: 'API_NOT_SUPPORTED' };
  if (caps.availability === 'unavailable' || caps.availability === 'no-api') {
    return { ok: false, error: 'MODEL_UNAVAILABLE' };
  }
  try {
    const session = await createChromeSession(language, 'chrome-gemini-nano');
    const reply = await session.prompt('Reply with exactly: OK', { signal: AbortSignal.timeout(30000) });
    session.destroy();
    resetChromeSession();
    return reply.toUpperCase().includes('OK') ? { ok: true } : { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'UNKNOWN';
    return { ok: false, error: msg.slice(0, 80) };
  }
}

async function createChromeSession(
  language: Language,
  modelId: ChromeModelId
): Promise<LanguageModelSession> {
  const lm = getLanguageModel();
  if (!lm) {
    throw new Error('CHROME_AI_UNSUPPORTED: LanguageModel API is not available in this browser.');
  }

  if (activeSession && activeSessionModel === modelId) {
    return activeSession;
  }

  if (activeSession) {
    activeSession.destroy();
    activeSession = null;
    activeSessionModel = null;
  }

  checkRateLimit('chrome');

  const session = await lm.create({
    expectedInputs: availabilityOptions(language, modelId).expectedInputs,
    expectedOutputs: availabilityOptions(language, modelId).expectedOutputs,
    temperature: 0.7,
    topK: 40,
    monitor(monitor) {
      monitor.addEventListener('downloadprogress', (e) => {
        const percent =
          e.total && e.total > 0 ? Math.round((e.loaded / e.total) * 100) : Math.round(e.loaded * 100);
        notifyProgress({
          loaded: e.loaded,
          total: e.total ?? null,
          percent: Number.isFinite(percent) ? percent : null,
        });
      });
    },
  });

  activeSession = session;
  activeSessionModel = modelId;
  return session;
}

export function resetChromeSession(): void {
  if (activeSession) {
    try {
      activeSession.destroy();
    } catch {
      /* ignore */
    }
  }
  activeSession = null;
  activeSessionModel = null;
}

function buildDrVeritasSystem(language: Language, contextBrief?: string): string {
  return language === 'de'
    ? `Du bist 'Dr. Veritas', eine skeptische KI. Bewerte Behauptungen mit [VERDICT: WAHR/FALSCH/UNBELEGT] am Anfang.${contextBrief ? `\n\nKontextpaket:\n${contextBrief}` : ''}`
    : `You are 'Dr. Veritas', a skeptical AI. Rate claims with [VERDICT: TRUE/FALSE/UNVERIFIED] at the start.${contextBrief ? `\n\nContext package:\n${contextBrief}` : ''}`;
}

function buildConversationPrompt(
  history: string[],
  userMessage: string,
  language: Language,
  contextBrief?: string
): string {
  const lines: string[] = [buildDrVeritasSystem(language, contextBrief), ''];
  history.forEach((msg, i) => {
    const role = i % 2 === 0 ? (language === 'de' ? 'Nutzer' : 'User') : 'Dr. Veritas';
    lines.push(`${role}: ${msg}`);
  });
  lines.push(`${language === 'de' ? 'Nutzer' : 'User'}: ${userMessage}`);
  lines.push(`${language === 'de' ? 'Dr. Veritas' : 'Dr. Veritas'}:`);
  return lines.join('\n');
}

/**
 * Stream chat via Chrome Prompt API (on-device Gemini Nano).
 */
export async function* streamChromeBuiltInChat(
  history: string[],
  message: string,
  language: Language,
  modelId: ChromeModelId = 'chrome-gemini-nano',
  contextBrief?: string,
  signal?: AbortSignal
): AsyncGenerator<string> {
  const guarded = guardPromptInput(message, 4000);
  if (!guarded.safe && import.meta.env.DEV) {
    console.warn('[AI Guard] Chrome chat injection attempt:', guarded.threats);
  }

  const session = await createChromeSession(language, modelId);
  const prompt = buildConversationPrompt(history, guarded.sanitized, language, contextBrief);

  let fullResponse = '';

  try {
    if (typeof session.promptStreaming === 'function') {
      const stream = session.promptStreaming(prompt, { signal });
      for await (const chunk of stream) {
        if (signal?.aborted) break;
        const text = typeof chunk === 'string' ? chunk : String(chunk);
        fullResponse += text;
        yield sanitizeAIOutput(text);
      }
    } else {
      const text = await session.prompt(prompt, { signal });
      fullResponse = text;
      yield sanitizeAIOutput(text);
    }
  } finally {
    trackCost('chrome', modelId, message, fullResponse, 'chrome-chat');
  }
}

export async function generateChromeBuiltInText(
  prompt: string,
  language: Language,
  modelId: ChromeModelId = 'chrome-gemini-nano'
): Promise<string> {
  const guarded = guardPromptInput(prompt, 8000);
  const session = await createChromeSession(language, modelId);
  const text = await session.prompt(guarded.sanitized, { signal: AbortSignal.timeout(120000) });
  trackCost('chrome', modelId, prompt, text, 'chrome-generate');
  return sanitizeAIOutput(text);
}
