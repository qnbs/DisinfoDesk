/**
 * Requests to OpenRouter and its answers (ADR-0012, section 6). No network here: see aiProviderService.ts.
 */
import type { ProviderChatMessage, ProviderConfig } from '../providerMessages';

/** What the user allows. Without a choice, hosts that store prompts for training are excluded. */
export interface OpenRouterPrivacy {
  allowDataCollection?: boolean;
  /** Only hosts that store nothing. */
  zeroRetention?: boolean;
}

export interface OpenRouterRequest extends ProviderConfig, OpenRouterPrivacy {
  stream?: boolean;
  schema?: { name: string; schema: Record<string, unknown> };
}

/** Reasoning counts towards the limit, so a limit sized for the answer alone cuts the answer off. */
const MIN_OUTPUT_TOKENS = 16_000;

const formatOf = ({ schema, responseFormat }: OpenRouterRequest) => {
  if (schema) return { type: 'json_schema', json_schema: { ...schema, strict: true } };
  return responseFormat === 'json' ? { type: 'json_object' } : undefined;
};

/**
 * There is never a list of `models`: it would let OpenRouter answer with another model, also with one that costs
 * money. A temperature is not sent, because many reasoning models refuse it.
 */
export function openRouterBody(messages: ProviderChatMessage[], request: OpenRouterRequest, model: string) {
  const format = formatOf(request);
  return {
    model,
    messages,
    max_tokens: Math.max(request.maxTokens ?? 0, MIN_OUTPUT_TOKENS),
    provider: {
      // Another host must not step in unnoticed.
      allow_fallbacks: false,
      data_collection: request.allowDataCollection ? 'allow' : 'deny',
      ...(request.zeroRetention && { zdr: true }),
      // Otherwise a host may ignore the format and answer with any text.
      ...(format && { require_parameters: true }),
    },
    ...(request.stream && { stream: true }),
    ...(format && { response_format: format }),
  };
}

interface Usage {
  prompt_tokens?: number;
  completion_tokens?: number;
  cost?: number;
}

interface ApiError {
  code?: number | string;
  message?: string;
}

interface Content {
  content?: string | null;
  refusal?: string | null;
}

interface Choice {
  finish_reason?: string | null;
  error?: ApiError;
  /** In a complete answer. */
  message?: Content;
  /** In a part of a stream. */
  delta?: Content;
}

/** A complete answer, or one part of a streamed one. */
export interface OpenRouterPayload {
  model?: string;
  provider?: string;
  usage?: Usage;
  error?: ApiError;
  choices?: Choice[];
}

/** What is known about an answer beyond its text. A missing value was not reported and must not be guessed. */
export interface AnswerDetails {
  /** The model that answered, as OpenRouter names it. */
  model?: string;
  /** The company that ran the model. */
  host?: string;
  costUsd?: number;
  inputTokens?: number;
  outputTokens?: number;
}

export function detailsOf({ model, provider, usage }: OpenRouterPayload): AnswerDetails {
  const details: AnswerDetails = {
    model, host: provider, costUsd: usage?.cost, inputTokens: usage?.prompt_tokens, outputTokens: usage?.completion_tokens,
  };
  return Object.fromEntries(Object.entries(details).filter(([, value]) => value !== undefined));
}

const NO_HOST = /no (available model provider|endpoints|allowed providers)|routing requirements|data policy/i;
const LIMIT = /limit|credit|quota/i;
const MODERATED = /moderation|flagged|guardrail/i;

/** The first match counts. */
const CAUSES: [number[], RegExp, string][] = [
  [[404, 503], NO_HOST, 'PROVIDER_NO_HOST'],
  [[403], MODERATED, 'PROVIDER_REFUSED'],
  [[402, 429], /(?:)/, 'PROVIDER_QUOTA'],
  [[403], LIMIT, 'PROVIDER_QUOTA'],
  [[401, 403], /(?:)/, 'PROVIDER_KEY_REJECTED'],
  [[404], /(?:)/, 'PROVIDER_MODEL_NOT_FOUND'],
];

/** Limits per minute end within one; what lasts longer is the limit of the day. */
const LONGEST_MINUTE_MS = 2 * 60_000;
/** Limits of an account or an organization, which also come without a time. */
const ACCOUNT_LIMIT = /new accounts|openrouter_guardrail/i;

/**
 * Who declined an answer with status 429. For its own limits on free models, OpenRouter names the end in a header;
 * without it, the host of the model has no capacity.
 */
function limitCause(detail: string, headers: Headers): string {
  const end = Number(headers.get('X-RateLimit-Reset'));
  if (end > 0) return end - Date.now() > LONGEST_MINUTE_MS ? 'PROVIDER_DAILY_LIMIT' : 'PROVIDER_MINUTE_LIMIT';
  return ACCOUNT_LIMIT.test(detail) ? 'PROVIDER_QUOTA' : 'PROVIDER_BUSY';
}

/**
 * The error for a status and the text of the provider. The text helps with the search for causes and is never shown.
 * The headers of an answer from a model tell the limits apart.
 */
export function openRouterError(status: number, detail = '', headers?: Headers): Error {
  const cause = status === 429 && headers
    ? limitCause(detail, headers)
    : CAUSES.find(([codes, pattern]) => codes.includes(status) && pattern.test(detail))?.[2];
  return new Error([cause ?? 'PROVIDER_UNAVAILABLE', `Provider API error ${status}`, detail.slice(0, 200)].filter(Boolean).join(': '));
}

const FINISH_ERRORS: Readonly<Record<string, string>> = {
  length: 'PROVIDER_TRUNCATED', content_filter: 'PROVIDER_REFUSED', error: 'PROVIDER_UNAVAILABLE',
};

const contentOf = ({ message, delta }: Choice): Content => message ?? delta ?? {};

export const textOf = ({ choices: [choice = {}] = [] }: OpenRouterPayload): string => contentOf(choice).content ?? '';

export const finishOf = ({ choices: [choice = {}] = [] }: OpenRouterPayload): string => choice.finish_reason ?? '';

/** Errors also arrive with status 200: before the first word, in the middle of a stream, or as the reason for its end. */
export function assertUsable(payload: OpenRouterPayload): void {
  const { error, choices: [choice = {}] = [] } = payload;
  const failure = error ?? choice.error;
  if (failure) throw openRouterError(Number(failure.code) || 502, failure.message);
  const reason = contentOf(choice).refusal ? 'PROVIDER_REFUSED' : FINISH_ERRORS[finishOf(payload)];
  if (reason) throw new Error(reason);
}

export function readAnswer(payload: OpenRouterPayload): AnswerDetails & { text: string } {
  assertUsable(payload);
  return { ...detailsOf(payload), text: textOf(payload) };
}
