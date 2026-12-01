import type { AIProvider, Language } from '../types';
import { getChatErrorMessage } from '../services/chatRoutingService';
import { translate } from '../i18n/translate';
import { namedProviderError } from './providerErrors';

export type ChatVerdict = 'TRUE' | 'FALSE' | 'MISLEADING' | 'UNVERIFIED' | 'DOCUMENTED' | null;

export interface ChatFinalizePayload {
  text: string;
  verdict: ChatVerdict;
}

const VERDICTS: Readonly<Record<string, ChatVerdict>> = {
  TRUE: 'TRUE', WAHR: 'TRUE',
  FALSE: 'FALSE', FALSCH: 'FALSE',
  MISLEADING: 'MISLEADING', IRREFÜHREND: 'MISLEADING',
  UNVERIFIED: 'UNVERIFIED', UNBELEGT: 'UNVERIFIED',
  DOCUMENTED: 'DOCUMENTED', DOKUMENTIERT: 'DOCUMENTED',
};

/** At the end and on a line of its own; with or without brackets and bold type. */
const MARK_AT_END = /(?:^|\n)[\s*]*\[?\**\s*VERDICT\s*\**\s*:\s*\**\s*(\p{L}+)\s*\**\]?\**[\s.]*$/iu;

/** Only a mark at the end counts: after the reasoning, and not one that the answer merely quotes. */
export function parseChatVerdict(fullResponse: string): ChatVerdict {
  const word = MARK_AT_END.exec(fullResponse)?.[1].toUpperCase() ?? '';
  return Object.hasOwn(VERDICTS, word) ? VERDICTS[word] : null;
}

/** Takes the mark out of the text; used before an answer is stored. */
export function buildChatFinalizePayload(fullResponse: string): ChatFinalizePayload {
  const verdict = parseChatVerdict(fullResponse);
  return { text: fullResponse.replace(MARK_AT_END, '').trim(), verdict };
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
  if (!accumulated.trim()) return getChatErrorMessage(error, language, provider);
  // An answer that ended early must not look complete, whatever the reason. Its verdict does not count either.
  const message = error instanceof Error ? error.message : '';
  const cause = message.includes('PROVIDER_TRUNCATED') ? null : namedProviderError(message, language);
  return `${accumulated}\n\n${cause ?? translate('services.routing.incomplete', {}, language)}`;
}
