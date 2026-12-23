import type { PersistedState } from 'redux-persist';
import type { Message } from '../../types';

/** The messages of the app up to v2.1.0, by their beginning. An answer may start with a warning sign as well. */
const SYSTEM_MESSAGES = [
  '[SYSTEM ERROR: Verbindung unterbrochen]', '[SYSTEM ERROR: Uplink interrupted]',
  '⚠️ **Kein Gemini API-Key.**', '⚠️ **No Gemini API key.**',
  '⚠️ **API-Key fehlt** für den', '⚠️ **API key missing** for the',
  '⚠️ **Chrome Built-in AI** ist in diesem', '⚠️ **Chrome Built-in AI** is unavailable.',
  '⚠️ **Ollama nicht erreichbar.**', '⚠️ **Ollama unreachable.**',
  '⚠️ Das gewählte Modell ist nicht verfügbar.', '⚠️ The selected model is not available.',
  '⚠️ Der Anbieter hat diese Anfrage abgelehnt.', '⚠️ The provider declined to answer this request.',
  '⚠️ Die Antwort wurde abgeschnitten und wird nicht angezeigt.', '⚠️ The answer was cut off and is not shown.',
];
const STOPPED = ['[Generierung abgebrochen]', '[Generation stopped]'];

/** Every answer by the rules begins with this line. */
const RULES = ['[Offline-Recherche-Assistent ·', '[Offline Research Assistant ·'];

const beginsWith = (text: string, beginnings: string[]): boolean => beginnings.some((beginning) => text.startsWith(beginning));

function originOf(text = ''): Message['origin'] {
  if (beginsWith(text, RULES)) return 'rules';
  return STOPPED.includes(text.trim()) || beginsWith(text, SYSTEM_MESSAGES) ? 'system' : undefined;
}

function withOrigin(message: Message): Message {
  if (message?.role !== 'model' || message.origin) return message;
  const origin = originOf(message.text);
  return origin ? { ...message, origin } : message;
}

/** v4 marks stored messages of the app and answers by its rules, which were kept as if an AI model had written them. */
export function migrateUiToV4(state: PersistedState): PersistedState {
  const chat = (state as { chat?: { messages?: unknown } } | undefined)?.chat;
  if (!state || !Array.isArray(chat?.messages)) return state;
  return { ...state, chat: { ...chat, messages: (chat.messages as Message[]).map(withOrigin) } } as PersistedState;
}
