import type { PersistedState } from 'redux-persist';
import type { Message } from '../../types';

/** How the app began its own messages before they carried an origin. */
const SYSTEM_MESSAGE = /^(⚠️|\[SYSTEM ERROR)/;

const withOrigin = (message: Message): Message =>
  message?.role === 'model' && !message.origin && SYSTEM_MESSAGE.test(message.text ?? '') ? { ...message, origin: 'system' } : message;

/** v4 marks stored messages of the app, which were kept as if an AI model had written them. */
export function migrateUiToV4(state: PersistedState): PersistedState {
  const chat = (state as { chat?: { messages?: unknown } } | undefined)?.chat;
  if (!state || !Array.isArray(chat?.messages)) return state;
  return { ...state, chat: { ...chat, messages: (chat.messages as Message[]).map(withOrigin) } } as PersistedState;
}
