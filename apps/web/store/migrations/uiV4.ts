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

const isFromApp = (text = ''): boolean =>
  STOPPED.includes(text.trim()) || SYSTEM_MESSAGES.some((beginning) => text.startsWith(beginning));

const withOrigin = (message: Message): Message =>
  message?.role === 'model' && !message.origin && isFromApp(message.text) ? { ...message, origin: 'system' } : message;

/** v4 marks stored messages of the app, which were kept as if an AI model had written them. */
export function migrateUiToV4(state: PersistedState): PersistedState {
  const chat = (state as { chat?: { messages?: unknown } } | undefined)?.chat;
  if (!state || !Array.isArray(chat?.messages)) return state;
  return { ...state, chat: { ...chat, messages: (chat.messages as Message[]).map(withOrigin) } } as PersistedState;
}
