/**
 * Routes debunk chat (and similar streaming UIs) to the configured AI provider.
 */
import type { AIProvider, Language } from '../types';
import { streamChatWithSkeptic, resetChatSession } from './geminiService';
import { callProvider, type ProviderChatMessage } from './aiProviderService';
import { streamChromeBuiltInChat, resetChromeSession, type ChromeModelId } from './chromeBuiltInService';
import { chatLocally } from './localFallbackService';
import { guardPromptInput } from './aiGuardService';
import { validateChatResponse } from './aiValidationSchemas';

export interface ChatRouteConfig {
  provider: AIProvider;
  model?: string;
  temperature?: number;
  thinkingBudget?: number;
  ollamaEndpoint?: string;
}

function isChromeModelId(model?: string): model is ChromeModelId {
  return model === 'chrome-gemini-nano' || model === 'chrome-gemini-nano-multilingual';
}

function buildSystemInstruction(language: Language, contextBrief?: string): string {
  return language === 'de'
    ? `Du bist 'Dr. Veritas', eine skeptische KI. Bewerte Behauptungen mit [VERDICT: WAHR/FALSCH/UNBELEGT] am Anfang.${contextBrief ? `\n\nKontextpaket:\n${contextBrief}` : ''}`
    : `You are 'Dr. Veritas', a skeptical AI. Rate claims with [VERDICT: TRUE/FALSE/UNVERIFIED] at the start.${contextBrief ? `\n\nContext package:\n${contextBrief}` : ''}`;
}

function historyToMessages(
  history: string[],
  userMessage: string,
  language: Language,
  contextBrief?: string
): ProviderChatMessage[] {
  const messages: ProviderChatMessage[] = [
    { role: 'system', content: buildSystemInstruction(language, contextBrief) },
  ];
  history.forEach((msg, i) => {
    messages.push({
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: msg,
    });
  });
  messages.push({ role: 'user', content: userMessage });
  return messages;
}

/** Yield text in small chunks for non-streaming providers (responsive UI). */
async function* yieldChunked(text: string, chunkSize = 24): AsyncGenerator<string> {
  for (let i = 0; i < text.length; i += chunkSize) {
    yield text.slice(i, i + chunkSize);
    await new Promise((r) => setTimeout(r, 0));
  }
}

export function resetChatSessionsForProvider(provider: AIProvider): void {
  if (provider === 'gemini') resetChatSession();
  if (provider === 'chrome') resetChromeSession();
}

/**
 * Unified streaming entry for Dr. Veritas chat.
 */
export async function* streamRoutedChat(
  history: string[],
  message: string,
  language: Language,
  config: ChatRouteConfig,
  contextBrief?: string,
  signal?: AbortSignal
): AsyncGenerator<string> {
  const guarded = guardPromptInput(message, 4000);

  switch (config.provider) {
    case 'gemini':
      yield* streamChatWithSkeptic(
        history,
        message,
        language,
        {
          model: config.model,
          temperature: config.temperature,
          thinkingBudget: config.thinkingBudget,
        },
        contextBrief
      );
      return;

    case 'chrome': {
      const chromeModel = isChromeModelId(config.model) ? config.model : 'chrome-gemini-nano';
      yield* streamChromeBuiltInChat(
        history,
        message,
        language,
        chromeModel,
        contextBrief,
        signal
      );
      return;
    }

    case 'local': {
      const local = await chatLocally(guarded.sanitized, language);
      const validated = validateChatResponse(local.text);
      yield* yieldChunked(validated);
      return;
    }

    case 'xai':
    case 'anthropic':
    case 'ollama': {
      const messages = historyToMessages(history, guarded.sanitized, language, contextBrief);
      const result = await callProvider(config.provider, messages, {
        model: config.model,
        temperature: config.temperature,
        maxTokens: 2048,
        ollamaEndpoint: config.ollamaEndpoint,
      });
      const validated = validateChatResponse(result.text);
      yield* yieldChunked(validated);
    }
  }
}

export function getChatErrorMessage(err: unknown, language: Language, provider: AIProvider): string {
  const errMsg = err instanceof Error ? err.message : '';
  if (errMsg.includes('MISSING_GEMINI_API_KEY')) {
    return language === 'de'
      ? '⚠️ **Kein Gemini API-Key.** Einstellungen → Datenschutz → BYOK.'
      : '⚠️ **No Gemini API key.** Settings → Privacy → BYOK.';
  }
  if (errMsg.includes('MISSING_XAI') || errMsg.includes('MISSING_ANTHROPIC')) {
    return language === 'de'
      ? '⚠️ **API-Key fehlt** für den gewählten Provider in den Einstellungen.'
      : '⚠️ **API key missing** for the selected provider in Settings.';
  }
  if (errMsg.includes('CHROME_AI_UNSUPPORTED') || errMsg.includes('MODEL_UNAVAILABLE')) {
    return language === 'de'
      ? '⚠️ **Chrome Built-in AI** ist in diesem Browser nicht verfügbar. Chrome 138+ Desktop und `chrome://flags/#prompt-api-for-gemini-nano` erforderlich.'
      : '⚠️ **Chrome Built-in AI** is unavailable. Requires Chrome 138+ desktop and the Gemini Nano flag enabled.';
  }
  if (provider === 'ollama' && (errMsg.includes('fetch') || errMsg.includes('Network'))) {
    return language === 'de'
      ? '⚠️ **Ollama nicht erreichbar.** Läuft der Server auf dem konfigurierten Endpoint?'
      : '⚠️ **Ollama unreachable.** Is the server running at your configured endpoint?';
  }
  return language === 'de'
    ? '[SYSTEM ERROR: Verbindung unterbrochen]'
    : '[SYSTEM ERROR: Uplink interrupted]';
}
