import type { HybridTaskId } from './hybrid/types';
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
import { combineSignals, executionMode, executionSignal, requireProvider } from './hybrid/executionAccess';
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
let activeSessionKey: string | null = null;
let detachSessionPolicy: (() => void) | undefined;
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
  language: Language = 'en',
  modelId: ChromeModelId = 'chrome-gemini-nano',
  allowDownload = false,
  callerSignal?: AbortSignal,
): Promise<{ ok: boolean; error?: string }> {
  const lifecycle = executionSignal(callerSignal);
  // An explicit model download follows the Settings action and policy revision.
  // The short timeout applies only to checking an already available model.
  const signal = allowDownload ? lifecycle : combineSignals([lifecycle, AbortSignal.timeout(30000)]);
  const caps = await inspectChromeBuiltInCapabilities(language, modelId);
  if (!caps.supported) return { ok: false, error: 'API_NOT_SUPPORTED' };
  if (caps.availability === 'unavailable' || caps.availability === 'no-api') {
    return { ok: false, error: 'MODEL_UNAVAILABLE' };
  }
  try {
    const permitted = requireProvider('enhanceTheory', { provider: 'chrome', signal });
    await createChromeSession(language, modelId, permitted, allowDownload);
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'UNKNOWN';
    return { ok: false, error: msg.slice(0, 80) };
  }
}

async function initializeChromeSession(
  lm: LanguageModelStatic,
  options: ReturnType<typeof availabilityOptions>,
  requestSignal: AbortSignal,
): Promise<LanguageModelSession> {
  // Chrome binds create()'s signal to the lifetime of the resulting session. The
  // request can cancel initialization, and only the session owner can destroy it after setup.
  const setup = new AbortController();
  const cancelSetup = () => setup.abort(requestSignal.reason);
  requestSignal.throwIfAborted();
  requestSignal.addEventListener('abort', cancelSetup, { once: true });
  try {
    return await lm.create({
      ...options,
      signal: setup.signal,
      temperature: 0.7,
      topK: 40,
      monitor(monitor) {
        monitor.addEventListener('downloadprogress', (event) => {
          if (requestSignal.aborted) return;
          const { loaded, total } = event;
          const percent = Math.round((total ? loaded / total : loaded) * 100);
          notifyProgress({ loaded, total: total ?? null, percent: Number.isFinite(percent) ? percent : null });
        });
      },
    });
  } finally {
    requestSignal.removeEventListener('abort', cancelSetup);
  }
}

function cachedChromeSession(key: string): LanguageModelSession | null {
  return activeSessionKey === key ? activeSession : null;
}

async function createChromeSession(
  language: Language,
  modelId: ChromeModelId,
  signal: AbortSignal,
  allowDownload = false,
): Promise<LanguageModelSession> {
  const lm = getLanguageModel();
  if (!lm) throw new Error('CHROME_AI_UNSUPPORTED: LanguageModel API is not available in this browser.');
  const key = `${language}:${modelId}`;
  const cached = cachedChromeSession(key);
  if (cached) return cached;

  const options = availabilityOptions(language, modelId);
  const availability = await lm.availability(options);
  signal.throwIfAborted();
  const canDownload = allowDownload && ['selected-provider', 'opt-in-hybrid'].includes(executionMode());
  if (availability !== 'available' && !canDownload) throw new Error('MODEL_UNAVAILABLE');
  checkRateLimit('chrome');
  const session = await initializeChromeSession(lm, options, signal);
  if (signal.aborted) {
    session.destroy();
    signal.throwIfAborted();
  }

  const concurrent = cachedChromeSession(key);
  if (concurrent) {
    session.destroy();
    return concurrent;
  }
  resetChromeSession();
  activeSession = session;
  activeSessionKey = key;
  const policySignal = executionSignal();
  policySignal.addEventListener('abort', resetChromeSession, { once: true });
  detachSessionPolicy = () => policySignal.removeEventListener('abort', resetChromeSession);
  return session;
}

export function resetChromeSession(): void {
  detachSessionPolicy?.();
  detachSessionPolicy = undefined;
  const session = activeSession;
  activeSession = null;
  activeSessionKey = null;
  try {
    session?.destroy();
  } catch {
    // Chrome may have already disposed of an unavailable model.
  }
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
  callerSignal?: AbortSignal
): AsyncGenerator<string> {
  const signal = requireProvider('debunkChat', { provider: 'chrome', signal: callerSignal });
  const guarded = guardPromptInput(message, 4000);
  if (!guarded.safe && import.meta.env.DEV) {
    console.warn('[AI Guard] Chrome chat injection attempt:', guarded.threats);
  }

  const session = await createChromeSession(language, modelId, signal);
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
      signal.throwIfAborted();
      fullResponse = text;
      yield sanitizeAIOutput(text);
    }
  } finally {
    if (!signal.aborted) trackCost({ provider: 'chrome', model: modelId, input: message, output: fullResponse, endpoint: 'chrome-chat' });
  }
}

export async function generateChromeBuiltInText(
  prompt: string,
  language: Language,
  modelId: ChromeModelId = 'chrome-gemini-nano',
  callerSignal?: AbortSignal,
  task: HybridTaskId = 'enhanceTheory',
): Promise<string> {
  const signal = requireProvider(task, { provider: 'chrome', signal: callerSignal });
  const guarded = guardPromptInput(prompt, 8000);
  const promptSignal = combineSignals([signal, AbortSignal.timeout(120000)]);
  const session = await createChromeSession(language, modelId, promptSignal);
  const text = await session.prompt(guarded.sanitized, { signal: promptSignal });
  promptSignal.throwIfAborted();
  trackCost({ provider: 'chrome', model: modelId, input: prompt, output: text, endpoint: 'chrome-generate' });
  return sanitizeAIOutput(text);
}
