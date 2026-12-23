import { describe, expect, it } from 'vitest';
import type { Message } from '../../types';
import { migrateUiToV4 } from '../../store/migrations/uiV4';
import { answeredTurns, conversation, withoutBoldMarkup } from '../../utils/chatConversation';

const messages: Message[] = [
  { role: 'user', text: 'Q1' }, { role: 'model', text: 'The connection was interrupted.', origin: 'system' },
  { role: 'user', text: 'Q2' }, { role: 'model', text: 'A2', origin: 'rules' },
  { role: 'user', text: 'Q3' }, { role: 'model', text: 'A3' },
  { role: 'user', text: 'Q4' },
];

describe('chat conversation', () => {
  it('gives a provider only answered questions, in turn', () => {
    expect(answeredTurns(messages)).toEqual(['Q2', 'A2', 'Q3', 'A3']);
    expect(answeredTurns([])).toEqual([]);
  });

  it('saves and exports no messages of the app', () => {
    expect(conversation(messages).map(({ text }) => text)).toEqual(['Q1', 'Q2', 'A2', 'Q3', 'A3', 'Q4']);
  });
});

it('takes bold markup out of answers, but leaves other asterisks and questions as they are', () => {
  expect(withoutBoldMarkup({ role: 'model', text: '**One** and **two**, 2 ** 3' })).toBe('One and two, 2 ** 3');
  expect(withoutBoldMarkup({ role: 'user', text: 'Explain **this** and 2 ** 3' })).toBe('Explain **this** and 2 ** 3');
});

describe('ui_state v4', () => {
  it('marks stored messages of the app and keeps everything else', () => {
    const state = {
      _persist: { version: 3, rehydrated: true }, activeFileId: 't4',
      chat: { input: 'draft', messages: [
        { role: 'user', text: '⚠️ What does this sign mean?' },
        { role: 'model', text: '⚠️ **No Gemini API key.** Settings → Privacy → BYOK.' },
        { role: 'model', text: '[SYSTEM ERROR: Uplink interrupted]' },
        { role: 'model', text: 'An answer.', verdict: 'FALSE' },
        { role: 'model', text: '[Generation stopped]' },
        { role: 'model', text: '[Offline-Recherche-Assistent · Deterministische lokale Suche, keine KI-Inferenz]\n\nTreffer' },
        { role: 'model', text: '⚠️ This claim is not supported by the evidence.' },
        { role: 'model', text: 'Half an answer\n\n[Generation stopped]' },
      ] },
    };
    const migrated = migrateUiToV4(state) as unknown as typeof state;
    expect(migrated.chat.messages.map((message) => (message as Message).origin)).toEqual([undefined, 'system', 'system', undefined, 'system', 'rules', undefined, undefined]);
    expect(migrated.chat.messages.map(({ text }) => text)).toEqual(state.chat.messages.map(({ text }) => text));
    expect(migrated).toMatchObject({ activeFileId: 't4', chat: { input: 'draft' } });
  });

  it.each([undefined, {}, { chat: null }, { chat: { messages: 'broken' } }])('leaves the state %j as it is', (state) => {
    expect(migrateUiToV4(state as never)).toBe(state);
  });
});
