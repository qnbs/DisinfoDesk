/** Reads a streamed answer of OpenRouter (server-sent events). */
import { assertUsable, detailsOf, finishOf, textOf, type AnswerDetails, type OpenRouterPayload } from './messages';

/** Lines can be split anywhere, also inside a character. */
async function* linesOf(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      const lines = (rest + decoder.decode(value, { stream: !done })).split(/\r?\n/);
      rest = done ? '' : lines.pop() ?? '';
      yield* lines;
      if (done) return;
    }
  } finally {
    // Also when the reader of the answer stops early: some hosts then stop generating.
    await reader.cancel().catch(() => undefined);
  }
}

function parse(data: string): OpenRouterPayload {
  try {
    return JSON.parse(data) as OpenRouterPayload;
  } catch {
    // A skipped part would leave a gap in the answer that nobody can see.
    throw new Error('PROVIDER_UNAVAILABLE: unreadable part of the stream');
  }
}

/** The parts of the answer up to its end mark. Lines that are not data are comments that keep the connection open. */
async function* payloadsOf(body: ReadableStream<Uint8Array>): AsyncGenerator<OpenRouterPayload> {
  for await (const line of linesOf(body)) {
    if (!line.startsWith('data:')) continue;
    const data = line.slice(5).trim();
    if (data === '[DONE]') return;
    yield parse(data);
  }
}

/**
 * Yields the text and returns the details. Fails if the answer is not complete, even after text has arrived.
 * `report` gets the details as they arrive, because an answer that fails can cost money too.
 */
export async function* readStream(
  body: ReadableStream<Uint8Array>,
  report?: (details: AnswerDetails) => void,
): AsyncGenerator<string, AnswerDetails> {
  let details: AnswerDetails = {};
  let finish = '';
  for await (const payload of payloadsOf(body)) {
    details = { ...details, ...detailsOf(payload) };
    report?.(details);
    const text = textOf(payload);
    if (text) yield text;
    assertUsable(payload);
    finish ||= finishOf(payload);
  }
  if (!finish) throw new Error('PROVIDER_TRUNCATED');
  return details;
}
