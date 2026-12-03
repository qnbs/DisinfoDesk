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
import { translate } from '../i18n/translate';
import { chatInstruction, chatMessage } from './prompts';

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
      statusMessage: translate('services.chrome.noApi', {}, language),
      downloadProgress: null,
    };
  }

  try {
    const availability = await lm.availability(availabilityOptions(language, modelId));
    const statusMessage =
      availability === 'available'
        ? translate('services.chrome.ready', {}, language)
        : availability === 'downloadable' || availability === 'downloading'
          ? translate('services.chrome.downloadRequired', {}, language)
          : translate('services.chrome.unavailable', {}, language);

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
      statusMessage: translate('services.chrome.queryFailed', {}, language),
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

function buildConversationPrompt(
  history: string[],
  userMessage: string,
  language: Language,
  contextBrief?: string
): string {
  const lines: string[] = [chatInstruction(language, contextBrief), ''];
  const roleUser = translate('services.prompts.roleUser', {}, language);
  const roleDr = translate('services.prompts.roleDrVeritas', {}, language);
  history.forEach((msg, i) => {
    const role = i % 2 === 0 ? roleUser : roleDr;
    lines.push(`${role}: ${i % 2 === 0 ? chatMessage(msg) : msg}`);
  });
  lines.push(`${roleUser}: ${chatMessage(userMessage)}`);
  lines.push(`${roleDr}:`);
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
    trackCost({ provider: 'chrome', model: modelId, input: message, output: fullResponse, endpoint: 'chrome-chat' });
  }
}

export async function generateChromeBuiltInText(
  prompt: string,
  language: Language,
  modelId: ChromeModelId = 'chrome-gemini-nano',
  signal?: AbortSignal,
): Promise<string> {
  if (signal?.aborted) {
    throw new DOMException('The operation was aborted.', 'AbortError');
  }
  const guarded = guardPromptInput(prompt, 8000);
  const session = await createChromeSession(language, modelId);
  const timeoutSignal = AbortSignal.timeout(120000);
  const promptSignal = signal
    ? typeof AbortSignal.any === 'function'
      ? AbortSignal.any([timeoutSignal, signal])
      : signal
    : timeoutSignal;
  const text = await session.prompt(guarded.sanitized, { signal: promptSignal });
  trackCost({ provider: 'chrome', model: modelId, input: prompt, output: text, endpoint: 'chrome-generate' });
  return sanitizeAIOutput(text);
}
