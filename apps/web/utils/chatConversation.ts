import type { Message } from '../types';

/** What may be saved or exported: messages of the app itself are no part of the conversation. */
export const conversation = (messages: readonly Message[]): Message[] => messages.filter(({ origin }) => origin !== 'system');

/** The earlier turns for a provider, which expects question and answer in turn. A question that only the app answered is left out. */
export const answeredTurns = (messages: readonly Message[]): string[] =>
  messages.flatMap((reply, i) => {
    const question = messages[i - 1];
    const answered = question?.role === 'user' && reply.role === 'model' && reply.origin !== 'system';
    return answered ? [question.text, reply.text] : [];
  });
