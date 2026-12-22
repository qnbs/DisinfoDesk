/**
 * Request bodies and responses of the HTTP providers. No network here: see aiProviderService.ts.
 */
import type { AIProvider } from '../types';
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

/** A model that the provider offers right now. */
export interface AvailableModel {
  id: string;
  /** The name that the provider gives it. */
  label?: string;
}

interface ModelList {
  data?: { id: string; display_name?: string }[];
  models?: { name: string; displayName?: string; supportedGenerationMethods?: string[] }[];
}

/** The lists also contain models for pictures, speech, search vectors and robots, which cannot write an answer. */
const NOT_FOR_TEXT = /image|banana|imagine|video|veo|lyria|tts|audio|live|voice|transcribe|translate|embedding|robotics|computer-use/i;

function listed(provider: AIProvider, { data = [], models = [] }: ModelList): AvailableModel[] {
  switch (provider) {
    case 'gemini':
      return models
        .filter(({ supportedGenerationMethods: methods }) => !methods || methods.includes('generateContent'))
        .map(({ name, displayName }) => ({ id: name.replace(/^models\//, ''), label: displayName }));
    case 'ollama': return models.map(({ name }) => ({ id: name.replace(/:latest$/, '') }));
    default: return data.map(({ id, display_name }) => ({ id, label: display_name }));
  }
}

/** The models in the answer of a list-models endpoint. What is installed locally is the user's choice and not filtered. */
export function availableModels(provider: AIProvider, list: ModelList): AvailableModel[] {
  const all = listed(provider, list);
  return provider === 'ollama' ? all : all.filter(({ id }) => !NOT_FOR_TEXT.test(id));
}
