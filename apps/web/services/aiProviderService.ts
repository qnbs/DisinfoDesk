import { combineSignals, configurationNetworkAllowed, requireProvider, executionSignal } from './hybrid/executionAccess';
import { parseOllamaEndpoint } from './hybrid/executionPlan';
import type { HybridTaskId } from './hybrid/types';
/**
 * AI Provider Abstraction Layer
 * Routes AI calls to the correct backend: Gemini SDK, xAI, Anthropic Claude, OpenRouter, or local Ollama.
 * Hardened with prompt injection guard, rate limiting, cost tracking, Zod validation, and DOMPurify.
 */
import type { AIProvider, MadeBy } from '../types';
import { priceOf, resolveModel, type ModelPrice } from '../config/aiModels';
import {
  anthropicBody, anthropicText, openAIBody, openAIText,
  type ProviderChatMessage, type ProviderConfig, providerCause,
} from './providerMessages';
import { detailsOf, openRouterBody, openRouterError, readAnswer, textOf, type AnswerDetails, type OpenRouterPayload, type OpenRouterRequest } from './openRouter/messages';
import { addCost, requireBudget } from './openRouter/budget';
import { listedModel, loadCatalog, type Catalog } from './openRouter/catalog';
import { keyLimitsOf, type KeyLimits } from './openRouter/keyLimits';
import { sendWithinLimits } from './openRouter/limits';
import { requestedPrivacy } from './openRouter/privacy';
import { keyOf, prepareSignIn, type SignInAnswer } from './openRouter/signIn';
import { readStream } from './openRouter/stream';
import { availableModels, type AvailableModel } from './modelLists';
import { madeByOf } from '../utils/madeBy';
import { secureApiKeyService } from './secureApiKeyService';
import { guardPromptInput, sanitizeAIOutput } from './aiGuardService';
import { checkRateLimit, trackCost } from './aiCostService';
import { validateProviderResponse } from './aiValidationSchemas';
import { generateChromeBuiltInText, testChromeBuiltInConnection, type ChromeModelId } from './chromeBuiltInService';

export type { ProviderChatMessage, ProviderConfig };

export interface ProviderResponse extends MadeBy {
  text: string;
}

// --- HTTP providers ---

type HttpProvider = 'xai' | 'anthropic' | 'ollama';
type CallConfig = ProviderConfig & Pick<OpenRouterRequest, 'schema'> & { ollamaEndpoint?: string; signal?: AbortSignal; task?: HybridTaskId };

function ollamaUrl(endpoint: string | undefined, path: string): string {
  const url = parseOllamaEndpoint(endpoint);
  if (!url) throw new Error('OLLAMA_ENDPOINT_INVALID');
  url.pathname = `${url.pathname.replace(/\/$/, '')}${path}`;
  return url.href;
}
const TIMEOUT_MS = 120_000;
const STREAM_TIMEOUT_MS = 300_000;
const OPENROUTER_URL = 'https://openrouter.ai/api/v1';
const KEY_OWNER = { xai: 'xAI', anthropic: 'Anthropic', openrouter: 'OpenRouter' } as const;

const anthropicHeaders = (apiKey: string) => ({
  'x-api-key': apiKey,
  'anthropic-version': '2023-06-01',
  'anthropic-dangerous-direct-browser-access': 'true',
});

interface Target {
  url: string;
  headers: Record<string, string>;
}

function createAbortError(): Error {
  return new DOMException('The operation was aborted.', 'AbortError');
}

/** Combine the per-request timeout with an optional caller AbortSignal (#373). */
function createRequestAbort(timeoutMs: number, callerSignal?: AbortSignal): { signal: AbortSignal; cleanup: () => void } {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!callerSignal) return { signal: timeoutSignal, cleanup: () => {} };
  if (typeof AbortSignal.any === 'function') {
    return { signal: AbortSignal.any([timeoutSignal, callerSignal]), cleanup: () => {} };
  }
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeoutMs);
  callerSignal.addEventListener('abort', abort, { once: true });
  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      callerSignal.removeEventListener('abort', abort);
    },
  };
}

async function requireKey(provider: keyof typeof KEY_OWNER): Promise<string> {
  const key = await secureApiKeyService.getProviderKey(provider);
  if (key) return key;
  throw new Error(`MISSING_${provider.toUpperCase()}_API_KEY: Please add your ${KEY_OWNER[provider]} API key in Settings.`);
}

async function targetOf(provider: HttpProvider, { ollamaEndpoint }: CallConfig): Promise<Target> {
  switch (provider) {
    case 'ollama':
      return { url: ollamaUrl(ollamaEndpoint, '/v1/chat/completions'), headers: {} };
    case 'anthropic':
      return { url: 'https://api.anthropic.com/v1/messages', headers: anthropicHeaders(await requireKey('anthropic')) };
    case 'xai':
      return { url: 'https://api.x.ai/v1/chat/completions', headers: { Authorization: `Bearer ${await requireKey('xai')}` } };
  }
}

/** Without a key (Ollama), only a missing model is a cause to name; its status 403 is about the address of the app. */
async function responseError(resp: Response, hasKey: boolean): Promise<Error> {
  const detail = (await resp.text().catch(() => '')).substring(0, 200);
  const cause = hasKey || resp.status === 404 ? providerCause(resp.status, detail) : undefined;
  return new Error([cause, `Provider API error ${resp.status}`, detail].filter(Boolean).join(': '));
}

async function postJson({ url, headers }: Target, body: unknown, callerSignal?: AbortSignal, localEndpoint = false) {
  callerSignal?.throwIfAborted();
  const { signal, cleanup } = createRequestAbort(TIMEOUT_MS, callerSignal);
  try {
    const resp = await fetch(url, {
      method: 'POST',
      ...(localEndpoint ? { redirect: 'error' } : {}),
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal,
    });
    if (resp.ok) return await resp.json();
    throw await responseError(resp, Object.keys(headers).length > 0);
  } finally {
    cleanup();
  }
}

async function requestText(provider: HttpProvider, messages: ProviderChatMessage[], config: CallConfig, model: string) {
  if (config.signal?.aborted) throw createAbortError();
  const target = await targetOf(provider, config);
  if (provider === 'anthropic') return anthropicText(await postJson(target, anthropicBody(messages, config, model), config.signal));
  return openAIText(await postJson(target, openAIBody(provider, messages, config, model), config.signal, provider === 'ollama'));
}

async function callHttp(provider: HttpProvider, messages: ProviderChatMessage[], config: CallConfig): Promise<ProviderResponse> {
  const model = resolveModel(provider, config.model);
  const text = await requestText(provider, messages, config, model);
  config.signal?.throwIfAborted();
  trackCost({ provider, model, input: messages.map(({ content }) => content).join('\n'), output: text, endpoint: 'callProvider' });
  const response: ProviderResponse = { text: sanitizeAIOutput(text), provider, model };
  return validateProviderResponse(response) || response;
}

// --- OpenRouter ---

/** The signal must stay in force until the answer has been read, so the caller ends it. */
async function openRouterResponse(messages: ProviderChatMessage[], config: CallConfig, stream: boolean, signal: AbortSignal) {
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${await requireKey('openrouter')}` };
  requireBudget(isFree(resolveModel('openrouter', config.model)));
  const body = JSON.stringify(openRouterBody(messages, { ...config, ...requestedPrivacy(), stream }, resolveModel('openrouter', config.model)));
  const response = await sendWithinLimits(
    () => fetch(`${OPENROUTER_URL}/chat/completions`, { method: 'POST', redirect: 'error', headers, body, signal }),
    signal,
  );
  if (response.ok) return response;
  throw openRouterError(response.status, await response.text().catch(() => ''), response.headers);
}

const isFree = (id: string): boolean => listedModel(id)?.free ?? priceOf(id)?.output === 0;

/** The price in the current list, or the one the app knows. */
export function openRouterPrice(id: string): ModelPrice | null {
  const { input, output } = listedModel(id) ?? priceOf(id) ?? {};
  return input === undefined || output === undefined ? null : { input, output };
}

/** Also for answers that failed or were cancelled: they can be billed. Nothing is recorded if nothing arrived. */
function recordOpenRouter(call: { model: string; input: string; output: string; endpoint: string; actual: AnswerDetails }): void {
  if (!call.output && call.actual.costUsd === undefined) return;
  const { costUSD } = trackCost({ ...call, provider: 'openrouter', price: openRouterPrice(call.model) });
  addCost(costUSD);
}

const inputOf = (messages: ProviderChatMessage[]) => messages.map(({ content }) => content).join('\n');

async function callOpenRouter(messages: ProviderChatMessage[], config: CallConfig): Promise<ProviderResponse> {
  const requested = resolveModel('openrouter', config.model);
  const { signal, cleanup } = createRequestAbort(TIMEOUT_MS, config.signal);
  try {
    const response = await openRouterResponse(messages, config, false, signal);
    const payload = (await response.json()) as OpenRouterPayload;
    const actual = detailsOf(payload);
    recordOpenRouter({ model: requested, input: inputOf(messages), output: textOf(payload), endpoint: 'callProvider', actual });
    const { text, model = requested } = readAnswer(payload);
    signal.throwIfAborted();
    return { text: sanitizeAIOutput(text), ...madeByOf({ ...actual, provider: 'openrouter', model }) };
  } finally {
    cleanup();
  }
}

/** The answer of OpenRouter as it arrives. Fails if it ends early; what has been shown until then is not complete. */
export async function* streamOpenRouter(
  messages: ProviderChatMessage[],
  config: CallConfig & { onMadeBy?: (madeBy: MadeBy) => void } = {},
): AsyncGenerator<string> {
  const permitted = requireProvider(config.task ?? 'debunkChat', { ...config, provider: 'openrouter' });
  checkRateLimit('openrouter');
  const guarded = messages.map(guardMessage);
  const { signal, cleanup } = createRequestAbort(STREAM_TIMEOUT_MS, permitted);
  let output = '';
  let actual: AnswerDetails = {};
  try {
    const { body } = await openRouterResponse(guarded, config, true, signal);
    if (!body) throw new Error('PROVIDER_TRUNCATED');
    for await (const text of readStream(body, (details) => { actual = details; })) {
      signal.throwIfAborted();
      output += text;
      yield text;
    }
  } finally {
    cleanup();
    // Also for an answer that ended early: what is shown of it was written by this model.
    if (output.trim()) config.onMadeBy?.(madeByOf({ model: resolveModel('openrouter', config.model), ...actual, provider: 'openrouter' }));
    recordOpenRouter({ model: resolveModel('openrouter', config.model), input: inputOf(guarded), output, endpoint: 'chat', actual });
  }
}

// --- On-device providers ---

const asPrompt = (messages: ProviderChatMessage[]) => messages.map(({ role, content }) => `${role}: ${content}`).join('\n');

async function callChrome(messages: ProviderChatMessage[], config: CallConfig): Promise<ProviderResponse> {
  if (config.signal?.aborted) throw createAbortError();
  const model = resolveModel('chrome', config.model);
  const text = await generateChromeBuiltInText(asPrompt(messages), 'en', model as ChromeModelId, config.signal, config.task);
  return { text: sanitizeAIOutput(text), provider: 'chrome', model };
}

// --- Unified provider call ---

/** User messages pass the prompt guard before they reach any provider. */
const guardMessage = (message: ProviderChatMessage): ProviderChatMessage =>
  message.role === 'user' ? { ...message, content: guardPromptInput(message.content, 8000).sanitized } : message;

export async function callProvider(
  provider: AIProvider,
  messages: ProviderChatMessage[],
  config: CallConfig = {}
): Promise<ProviderResponse> {
  if (provider === 'gemini') throw new Error('GEMINI_USE_NATIVE_SDK: Use geminiService.ts for Gemini calls.');
  config = { ...config, signal: requireProvider(config.task ?? 'enhanceTheory', { ...config, provider }) };
  // Each request counts once. The Chrome service counts its own, also those that do not pass here.
  if (provider !== 'chrome') checkRateLimit(provider);
  const guarded = messages.map(guardMessage);
  switch (provider) {
    case 'chrome': return callChrome(guarded, config);
    case 'openrouter': return callOpenRouter(guarded, config);
    default: return callHttp(provider, guarded, config);
  }
}

// --- Available models and connection test ---

interface ConnectionResult {
  ok: boolean;
  error?: string;
  /** Models that the key may use. Kept in memory only. */
  models?: AvailableModel[];
}

interface Credentials {
  apiKey?: string;
  ollamaEndpoint?: string;
}

function testTargetOf(provider: HttpProvider | 'openrouter', { apiKey = '', ollamaEndpoint }: Credentials): Target {
  switch (provider) {
    case 'ollama': return { url: ollamaUrl(ollamaEndpoint, '/api/tags'), headers: {} };
    case 'xai': return { url: 'https://api.x.ai/v1/models', headers: { Authorization: `Bearer ${apiKey}` } };
    case 'anthropic': return { url: 'https://api.anthropic.com/v1/models?limit=1000', headers: anthropicHeaders(apiKey) };
    // The list of models is public and says nothing about a key.
    case 'openrouter': return { url: `${OPENROUTER_URL}/key`, headers: { Authorization: `Bearer ${apiKey}` } };
  }
}

/** A request that proves that a key works, without naming a model and without costs. */
async function testHttpProvider(provider: HttpProvider | 'openrouter', credentials: Credentials): Promise<ConnectionResult> {
  if (!configurationNetworkAllowed(provider, credentials.ollamaEndpoint)) return { ok: false, error: 'AI_POLICY_UNAVAILABLE' };
  if (provider !== 'ollama' && !credentials.apiKey) return { ok: false, error: 'NO_KEY' };
  const { url, headers } = testTargetOf(provider, credentials);
  const signal = executionSignal(AbortSignal.timeout(10000));
  const resp = await fetch(url, { method: 'GET', headers, redirect: 'error', signal });
  if (resp.ok) {
    const answer = await resp.json();
    const models = provider === 'openrouter' ? undefined : availableModels(provider, answer);
    signal.throwIfAborted();
    return { ok: true, models };
  }
  return { ok: false, error: resp.status === 401 ? 'INVALID_KEY' : `HTTP_${resp.status}` };
}

export async function testProviderConnection(
  provider: AIProvider,
  apiKey?: string,
  ollamaEndpoint?: string
): Promise<ConnectionResult> {
  try {
    switch (provider) {
      case 'gemini': return apiKey ? await secureApiKeyService.testApiKey(apiKey) : { ok: false, error: 'NO_KEY' };
      case 'chrome': return await testChromeBuiltInConnection('en');
      default: return await testHttpProvider(provider, { apiKey, ollamaEndpoint });
    }
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

const storedKey = {
  gemini: () => secureApiKeyService.getApiKey(),
  xai: () => secureApiKeyService.getProviderKey('xai'),
  anthropic: () => secureApiKeyService.getProviderKey('anthropic'),
  openrouter: () => secureApiKeyService.getProviderKey('openrouter'),
};

async function listModels(provider: AIProvider, { apiKey, ollamaEndpoint }: Credentials): Promise<AvailableModel[] | null> {
  const { models = [] } = await testProviderConnection(provider, apiKey, ollamaEndpoint);
  return models.length > 0 ? models : null;
}

/** The limits of the stored key. The balance of the account is not among them: only a management key may read it. */
export async function loadKeyLimits(): Promise<KeyLimits> {
  if (!configurationNetworkAllowed('openrouter')) throw new Error('AI_POLICY_UNAVAILABLE');
  const { url, headers } = testTargetOf('openrouter', { apiKey: await requireKey('openrouter') });
  const signal = combineSignals([executionSignal(), AbortSignal.timeout(10_000)]);
  const response = await fetch(url, { headers, redirect: 'error', signal });
  if (!response.ok) throw openRouterError(response.status, await response.text().catch(() => ''));
  return keyLimitsOf(await response.json());
}

/** Leaves the app for the sign-in at OpenRouter. */
export async function startOpenRouterSignIn(): Promise<void> {
  if (!configurationNetworkAllowed('openrouter')) throw new Error('AI_POLICY_UNAVAILABLE');
  location.assign(await prepareSignIn());
}

/** Exchanges the code for a key and stores it like one that was entered by hand. */
export async function finishOpenRouterSignIn({ code, verifier }: SignInAnswer): Promise<void> {
  if (!configurationNetworkAllowed('openrouter')) throw new Error('AI_POLICY_UNAVAILABLE');
  const response = await fetch(`${OPENROUTER_URL}/auth/keys`, {
    method: 'POST',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, code_verifier: verifier, code_challenge_method: 'S256' }),
    signal: combineSignals([executionSignal(), AbortSignal.timeout(20_000)]),
  });
  if (!response.ok) throw openRouterError(response.status, await response.text().catch(() => ''));
  const key = keyOf(await response.json());
  if (!secureApiKeyService.validateKeyFormat(key, 'openrouter').valid) throw new Error('PROVIDER_KEY_REJECTED');
  await secureApiKeyService.setProviderKey('openrouter', key);
}

/** The public list of OpenRouter. It needs no key, and none is sent, so that it can be stored. */
export async function loadOpenRouterCatalog(): Promise<Catalog> {
  if (!configurationNetworkAllowed('openrouter')) throw new Error('AI_POLICY_UNAVAILABLE');
  return loadCatalog(async () => {
    const signal = combineSignals([executionSignal(), AbortSignal.timeout(20_000)]);
    const response = await fetch(`${OPENROUTER_URL}/models?limit=1000`, { redirect: 'error', credentials: 'omit', signal });
    if (!response.ok) throw openRouterError(response.status, '');
    return response.json();
  });
}

/** The models available to the user right now, or null if that is not known. */
export async function listAvailableModels(provider: AIProvider, ollamaEndpoint?: string): Promise<AvailableModel[] | null> {
  if (provider === 'chrome' || !configurationNetworkAllowed(provider, ollamaEndpoint)) return null;
  const signal = executionSignal();
  if (provider === 'ollama') return listModels(provider, { ollamaEndpoint });
  const apiKey = await storedKey[provider]();
  return apiKey && !signal.aborted ? listModels(provider, { apiKey }) : null;
}
