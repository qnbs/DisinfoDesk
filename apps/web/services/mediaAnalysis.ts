/** The analysis of a film or a book with a provider other than Gemini, which has its own path in geminiService.ts. */
import type { Language, MediaAnalysisResponse, MediaItem } from '../types';
import { cleanJsonOutput } from '../utils/aiJsonParsing';
import { madeByOf } from '../utils/madeBy';
import { checkRateLimit } from './aiCostService';
import { sanitizeAIOutput } from './aiGuardService';
import type { AIRequestConfig } from './aiOrchestrationService';
import { callProvider } from './aiProviderService';
import { dbService } from './dbService';
import { mediaPrompt } from './prompts';

const PARTS = ['plotSummary', 'hiddenSymbolism', 'predictiveProgramming', 'realWorldParallels'] as const;

const SCHEMA = {
  name: 'media_analysis',
  schema: {
    type: 'object',
    properties: Object.fromEntries(PARTS.map((part) => [part, { type: 'string' }])),
    required: PARTS,
    additionalProperties: false,
  },
};

/** All parts, or an error: a gap filled by the app would look like a finding of the model. */
function partsOf(text: string): MediaAnalysisResponse {
  const answer = JSON.parse(cleanJsonOutput(text)) as Record<string, unknown> | null;
  return Object.fromEntries(PARTS.map((part) => {
    const value = answer?.[part];
    if (typeof value !== 'string' || !value.trim()) throw new Error('PROVIDER_INVALID_ANSWER');
    return [part, sanitizeAIOutput(value)];
  }));
}

export async function analyzeMediaWithProvider(
  item: MediaItem,
  language: Language,
  { provider, model, signal }: AIRequestConfig & { signal: AbortSignal },
): Promise<MediaAnalysisResponse> {
  checkRateLimit(provider);
  const messages = [{ role: 'user' as const, content: mediaPrompt(item, language) }];
  const result = await callProvider(provider, messages, { model, signal, maxTokens: 4096, schema: SCHEMA });
  const data = { ...partsOf(result.text), madeBy: madeByOf(result) };
  signal.throwIfAborted();
  const record = { id: item.id, title: item.title, timestamp: Date.now(), data, language, mediaType: item.type };
  // The analysis is shown even if it cannot be saved.
  await dbService.saveMediaAnalysis(record, signal).catch(() => undefined);
  signal.throwIfAborted();
  return data;
}
