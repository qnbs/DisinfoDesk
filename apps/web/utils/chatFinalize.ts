import type { AIProvider, Language } from '../types';
import { getChatErrorMessage } from '../services/chatRoutingService';

export type ChatVerdict = 'TRUE' | 'FALSE' | 'MISLEADING' | 'UNVERIFIED' | null;

export interface ChatFinalizePayload {
  text: string;
  verdict: ChatVerdict;
}

const VERDICT_REGEX =
  /\[?\**VERDICT\**:\s*(WAHR|FALSCH|IRREFÜHREND|UNBELEGT|TRUE|FALSE|MISLEADING|UNVERIFIED)\]?/i;

export function parseChatVerdict(fullResponse: string): ChatVerdict {
  const match = fullResponse.match(VERDICT_REGEX);
  if (!match) return null;

  const v = match[1].toUpperCase();
  if (v.includes('WAHR') || v.includes('TRUE')) return 'TRUE';
  if (v.includes('FALSCH') || v.includes('FALSE')) return 'FALSE';
  if (v.includes('IRREF') || v.includes('MISLEAD')) return 'MISLEADING';
  return 'UNVERIFIED';
}

/** Strip verdict marker and trim — used before persisting assistant message text. */
export function buildChatFinalizePayload(fullResponse: string): ChatFinalizePayload {
  const verdict = parseChatVerdict(fullResponse);
  const text = fullResponse.replace(VERDICT_REGEX, '').trim();
  return { text, verdict };
}

/**
 * When streaming fails before any chunk, map the error to user-visible text
 * so finalize does not overwrite with an empty string.
 */
export function resolveStreamResponseOnError(
  accumulated: string,
  error: unknown,
  language: Language,
  provider: AIProvider
): string {
  if (accumulated.trim().length > 0) return accumulated;
  return getChatErrorMessage(error, language, provider);
}
