/**
 * Request bodies and responses of the HTTP providers. No network here: see aiProviderService.ts.
 */
import { acceptsEffort, effortFor } from '../config/aiModels';

export interface ProviderChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ProviderConfig {
  model?: string;
  /** Sent to Ollama only: Claude refuses it, and the others ignore it or do not document it. */
  temperature?: number;
  maxTokens?: number;
  thinkingBudget?: number;
  systemPrompt?: string;
  responseFormat?: 'text' | 'json';
}

/** Reasoning counts towards the limit, so a limit sized for the answer alone cuts the answer off. */
const REASONING_MAX_TOKENS = 16_000;

export function anthropicBody(messages: ProviderChatMessage[], config: ProviderConfig, model: string) {
  const system = messages.find((message) => message.role === 'system')?.content;
  return {
    model,
    max_tokens: Math.max(config.maxTokens ?? 0, REASONING_MAX_TOKENS),
    messages: messages.filter((message) => message.role !== 'system'),
    ...(system && { system }),
    ...(acceptsEffort(model) && { output_config: { effort: effortFor(config.thinkingBudget) } }),
  };
}

interface AnthropicResponse {
  stop_reason?: string;
  content?: { type: string; text?: string }[];
}

export function anthropicText({ stop_reason, content = [] }: AnthropicResponse): string {
  if (stop_reason === 'refusal') throw new Error('PROVIDER_REFUSED');
  if (stop_reason === 'max_tokens') throw new Error('PROVIDER_TRUNCATED');
  return content.filter(({ type }) => type === 'text').map(({ text }) => text ?? '').join('');
}

export function openAIBody(
  provider: 'xai' | 'ollama',
  messages: ProviderChatMessage[],
  config: ProviderConfig,
  model: string,
) {
  const sampling = provider === 'ollama'
    ? { temperature: config.temperature ?? 0.7, max_tokens: config.maxTokens ?? 2048 }
    : { max_tokens: Math.max(config.maxTokens ?? 0, REASONING_MAX_TOKENS) };
  return {
    model,
    messages,
    ...sampling,
    ...(config.responseFormat === 'json' && { response_format: { type: 'json_object' } }),
  };
}

interface OpenAIResponse {
  choices?: { message?: { content?: string | null; refusal?: string | null } }[];
}

export function openAIText({ choices = [] }: OpenAIResponse): string {
  const message = choices[0]?.message;
  if (message?.refusal) throw new Error('PROVIDER_REFUSED');
  return message?.content ?? '';
}

/** The parts of a Gemini answer, or of a chunk of it, that say whether it is complete. */
export interface GeminiEnd {
  candidates?: { finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
}

const COMPLETE = [undefined, 'STOP', 'FINISH_REASON_UNSPECIFIED'];

/** The SDK returns the text of blocked and cut-off answers like any other; it must not count as a result. */
export function assertComplete({ candidates = [], promptFeedback }: GeminiEnd): void {
  const reason = candidates[0]?.finishReason;
  if (reason === 'MAX_TOKENS') throw new Error('PROVIDER_TRUNCATED');
  if (promptFeedback?.blockReason || !COMPLETE.includes(reason)) throw new Error('PROVIDER_REFUSED');
}

interface GeminiPart {
  thought?: boolean;
  inlineData?: { data?: string; mimeType?: string };
}

/** The image as a data URL. Interim images are marked as thoughts and are not the result. */
export function finalImage(parts: GeminiPart[] = []): string | null {
  const image = parts.find(({ inlineData, thought }) => inlineData?.data && !thought)?.inlineData;
  return image ? `data:${image.mimeType ?? 'image/png'};base64,${image.data}` : null;
}

const STATUS_CAUSES: Record<number, string> = {
  401: 'PROVIDER_KEY_REJECTED', 402: 'PROVIDER_QUOTA', 403: 'PROVIDER_KEY_REJECTED', 404: 'PROVIDER_MODEL_NOT_FOUND', 429: 'PROVIDER_QUOTA',
};
/** Some causes arrive as a general error, or without a status when a socket closes; only the text names them. */
const TEXT_CAUSES: [RegExp, string][] = [
  [/API_KEY_INVALID|API key (not valid|expired)|incorrect API key/i, 'PROVIDER_KEY_REJECTED'],
  [/RESOURCE_EXHAUSTED|exceeded your current quota|credit balance/i, 'PROVIDER_QUOTA'],
];

/** The code of a cause that the user can act on, or undefined. The answer of the provider itself is never shown. */
export function providerCause(status: number | undefined, text = ''): string | undefined {
  return TEXT_CAUSES.find(([pattern]) => pattern.test(text))?.[1] ?? STATUS_CAUSES[status ?? 0];
}
