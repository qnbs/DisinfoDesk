/**
 * Routes debunk chat (and similar streaming UIs) to the configured AI provider.
 */
import type { AIProvider, Language, MadeBy, Theory } from '../types';
import { ExecutionUnavailableError, executionMode, executionSignal, planForTask } from './hybrid/executionAccess';
import type { HybridExecutionMode } from './hybrid/types';
import { streamChatWithSkeptic, resetChatSession } from './geminiService';
import { madeByOf } from '../utils/madeBy';
import { callProvider, streamOpenRouter, type ProviderChatMessage } from './aiProviderService';
import { streamChromeBuiltInChat, resetChromeSession, type ChromeModelId } from './chromeBuiltInService';
import { guardPromptInput } from './aiGuardService';
import { validateChatResponse } from './aiValidationSchemas';
import { translate } from '../i18n/translate';
import { chatInstruction, chatMessage } from './prompts';
import { namedProviderError } from '../utils/providerErrors';

export interface ChatRouteConfig {
  provider: AIProvider;
  model?: string;
  temperature?: number;
  thinkingBudget?: number;
  ollamaEndpoint?: string;
  hybridExecutionMode?: HybridExecutionMode;
  theories?: readonly Theory[];
  offlineContextId?: string | null;
  recentUserTurns?: readonly string[];
  /** Called when the rules of the app answer, not the provider. */
  onRules?: () => void;
  /** Called after an answer of a provider that says which model wrote it. */
  onMadeBy?: (madeBy: MadeBy) => void;
}

const tellMadeBy = ({ onMadeBy }: ChatRouteConfig, answer: MadeBy): void => onMadeBy?.(madeByOf(answer));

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
    { role: 'system', content: chatInstruction(language, contextBrief) },
  ];
  history.forEach((msg, i) => {
    messages.push({
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: i % 2 === 0 ? chatMessage(msg) : msg,
    });
  });
  messages.push({ role: 'user', content: chatMessage(userMessage) });
  return messages;
}

/** Yield text in small chunks for non-streaming providers (responsive UI). */
async function* yieldChunked(text: string, chunkSize = 24, signal?: AbortSignal): AsyncGenerator<string> {
  for (let i = 0; i < text.length; i += chunkSize) {
    if (signal?.aborted) return;
    yield text.slice(i, i + chunkSize);
    await new Promise((r) => setTimeout(r, 0));
  }
}

async function* streamOfflineCatalogAssistant(params: {
  message: string;
  language: Language;
  signal?: AbortSignal;
  maxHits: number;
  contextId?: string | null;
  recentUserTurns?: readonly string[];
  theories?: readonly Theory[];
  onRules?: () => void;
}): AsyncGenerator<string> {
  params.onRules?.();
  resetChatSession();
  const [{ streamOfflineAssistantResponse }, { AUTHORS_FULL }, { MEDIA_ITEMS }, { getStaticTheories }] =
    await Promise.all([
      import('./hybrid/offlineAssistant'),
      import('../data/enriched'),
      import('../constants'),
      import('../utils/theoryCatalog'),
    ]);
  const snapshot = {
    language: params.language,
    theories: params.theories ?? getStaticTheories(params.language),
    authors: AUTHORS_FULL,
    media: MEDIA_ITEMS,
  };
  yield* streamOfflineAssistantResponse({
    input: {
      message: params.message,
      language: params.language,
      snapshot,
      contextId: params.contextId,
      recentUserTurns: params.recentUserTurns,
      maxHits: params.maxHits,
    },
    signal: params.signal,
  });
}

interface ProviderChatParams {
  history: string[];
  message: string;
  sanitized: string;
  language: Language;
  config: ChatRouteConfig;
  contextBrief?: string;
  signal?: AbortSignal;
}

/** Providers that are reached over HTTP. Ollama is one of them, though it usually runs on the same computer. */
async function* streamHttpChat(
  provider: Exclude<AIProvider, 'gemini' | 'chrome'>,
  { history, sanitized, language, config, contextBrief, signal }: ProviderChatParams,
): AsyncGenerator<string> {
  const messages = historyToMessages(history, sanitized, language, contextBrief);
  const request = { model: config.model, maxTokens: 2048, task: 'debunkChat', signal } as const;
  if (provider === 'openrouter') {
    // Unchanged, as with Gemini: a part can be only a line break, and the chat shows text, never markup.
    yield* streamOpenRouter(messages, { ...request, onMadeBy: config.onMadeBy });
    return;
  }
  const { temperature, thinkingBudget, ollamaEndpoint } = config;
  const result = await callProvider(provider, messages, { ...request, temperature, thinkingBudget, ollamaEndpoint });
  if (signal?.aborted) return;
  // Without a text, the chat shows a sentence of the app, which no model wrote.
  if (result.text.trim()) tellMadeBy(config, result);
  yield* yieldChunked(validateChatResponse(result.text), 24, signal);
}

async function* streamSelectedProviderChat(params: ProviderChatParams): AsyncGenerator<string> {
  const { history, message, language, config, contextBrief, signal } = params;
  switch (config.provider) {
    case 'gemini':
      yield* streamChatWithSkeptic(
        history,
        message,
        language,
        { model: config.model, thinkingBudget: config.thinkingBudget },
        contextBrief,
        signal,
      );
      return;
    case 'chrome': {
      const chromeModel = isChromeModelId(config.model) ? config.model : 'chrome-gemini-nano';
      yield* streamChromeBuiltInChat(history, message, language, chromeModel, contextBrief, signal);
      return;
    }
    default:
      yield* streamHttpChat(config.provider, params);
  }
}

export function resetChatSessionsForProvider(provider: AIProvider): void {
  if (provider === 'gemini') resetChatSession();
  if (provider === 'chrome') resetChromeSession();
}

async function canFallbackAfterProviderFailure(params: {
  mode: HybridExecutionMode;
  allowHeuristicFallback: boolean;
  yieldedAny: boolean;
  error: unknown;
  signal?: AbortSignal;
}): Promise<boolean> {
  if (params.signal?.aborted || params.yieldedAny || !params.allowHeuristicFallback) return false;
  const { classifyProviderFailure, shouldFallbackToHeuristic } = await import('./hybrid/routingPolicy');
  const failure = classifyProviderFailure(params.error, navigator.onLine);
  return shouldFallbackToHeuristic(params.mode, failure);
}

/**
 * Unified streaming entry for Dr. Veritas chat with hybrid execution policy support (#436, #437).
 */
export async function* streamRoutedChat(
  history: string[],
  message: string,
  language: Language,
  config: ChatRouteConfig,
  contextBrief?: string,
  callerSignal?: AbortSignal
): AsyncGenerator<string> {
  const signal = executionSignal(callerSignal);
  signal.throwIfAborted();
  const guarded = guardPromptInput(message, 4000);
  const mode = executionMode(config.hybridExecutionMode);
  const plan = planForTask('debunkChat', { ...config, hybridExecutionMode: mode }, true);
  if (plan.primary === 'abstain') throw new ExecutionUnavailableError('debunkChat');
  const providerParams = {
    history,
    message,
    sanitized: guarded.sanitized,
    language,
    config,
    contextBrief,
    signal,
  };

  const historyStart = Math.max(0, history.length - 8);
  const offlineParams = {
    message: guarded.sanitized,
    language,
    contextId: config.offlineContextId,
    recentUserTurns: config.recentUserTurns ?? history.slice(historyStart).filter((_, i) => (historyStart + i) % 2 === 0),
    signal,
    maxHits: plan.preferredTier === 'basic' ? 2 : 5,
    theories: config.theories,
    onRules: config.onRules,
  };

  if (plan.primary !== 'provider') {
    yield* streamOfflineCatalogAssistant(offlineParams);
    return;
  }

  let yieldedAny = false;
  try {
    for await (const chunk of streamSelectedProviderChat(providerParams)) {
      signal.throwIfAborted();
      yieldedAny = true;
      yield chunk;
    }
    signal.throwIfAborted();
  } catch (error) {
    const fallbackAllowed = await canFallbackAfterProviderFailure({
      mode,
      allowHeuristicFallback: plan.allowHeuristicFallback,
      yieldedAny,
      error,
      signal,
    });
    if (!fallbackAllowed) throw error;
    yield* streamOfflineCatalogAssistant(offlineParams);
  }
}

/** The first match counts; an entry with a provider applies to that provider only. */
const ROUTING_ERRORS: [RegExp, string, AIProvider?][] = [
  [/fetch|Network/, 'services.routing.ollamaUnreachable', 'ollama'],
];

export function getChatErrorMessage(err: unknown, language: Language, provider: AIProvider): string {
  const message = err instanceof Error ? err.message : '';
  const known = ROUTING_ERRORS.find(([pattern, , only = provider]) => only === provider && pattern.test(message));
  return namedProviderError(message, language)
    ?? translate(known?.[1] ?? 'services.routing.connectionInterrupted', {}, language);
}
