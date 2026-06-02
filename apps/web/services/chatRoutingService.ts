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
import { buildDrVeritasSystemInstruction, translate } from '../i18n/translate';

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

function historyToMessages(
  history: string[],
  userMessage: string,
  language: Language,
  contextBrief?: string
): ProviderChatMessage[] {
  const messages: ProviderChatMessage[] = [
    { role: 'system', content: buildDrVeritasSystemInstruction(language, contextBrief) },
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
    return translate('services.routing.missingGeminiKey', {}, language);
  }
  if (errMsg.includes('MISSING_XAI') || errMsg.includes('MISSING_ANTHROPIC')) {
    return translate('services.routing.missingProviderKey', {}, language);
  }
  if (errMsg.includes('CHROME_AI_UNSUPPORTED') || errMsg.includes('MODEL_UNAVAILABLE')) {
    return translate('services.routing.chromeUnavailable', {}, language);
  }
  if (provider === 'ollama' && (errMsg.includes('fetch') || errMsg.includes('Network'))) {
    return translate('services.routing.ollamaUnreachable', {}, language);
  }
  return translate('services.routing.connectionInterrupted', {}, language);
}
