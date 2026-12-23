import { describe, expect, it, vi } from 'vitest';
import { readStream } from '@/services/openRouter/stream';

const data = (payload: unknown) => `data: ${JSON.stringify(payload)}\n\n`;
const text = (content: string) => data({ model: 'm', provider: 'Host', choices: [{ delta: { content }, finish_reason: null }] });
const END = data({ choices: [{ delta: { content: '' }, finish_reason: 'stop' }] });
const USAGE = data({ choices: [{ delta: {}, finish_reason: 'stop' }], usage: { cost: 0.002, prompt_tokens: 4, completion_tokens: 9 } });

function bodyOf(content: string, size = content.length * 4, cancel = vi.fn()) {
  const bytes = new TextEncoder().encode(content);
  let position = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (position >= bytes.length) return controller.close();
      controller.enqueue(bytes.slice(position, position + size));
      position += size;
    },
    cancel,
  }, { highWaterMark: 0 });
}

async function readAll(body: ReadableStream<Uint8Array>) {
  const parts: string[] = [];
  const stream = readStream(body);
  for (;;) {
    const { done, value } = await stream.next();
    if (done) return { parts, details: value };
    parts.push(value as string);
  }
}

describe('streamed answers of OpenRouter', () => {
  it.each([1, 3, 1000])('are read completely in pieces of %i bytes', async (size) => {
    const body = bodyOf(`: OPENROUTER PROCESSING\n\n${text('Grüße ')}${text('🌍')}${END}${USAGE}data: [DONE]\n\n`, size);
    const { parts, details } = await readAll(body);
    expect(parts.join('')).toBe('Grüße 🌍');
    expect(details).toEqual({ model: 'm', host: 'Host', costUsd: 0.002, inputTokens: 4, outputTokens: 9 });
  });

  it('accept Windows line ends and a missing last line break', async () => {
    const { parts } = await readAll(bodyOf(`${text('Hi')}${END}`.replaceAll('\n', '\r\n').trimEnd()));
    expect(parts).toEqual(['Hi']);
  });

  it.each([
    ['an error in the middle', data({ error: { code: 502, message: 'gone' }, choices: [{ delta: {}, finish_reason: 'error' }] }), 'PROVIDER_UNAVAILABLE'],
    ['the length limit', data({ choices: [{ delta: {}, finish_reason: 'length' }] }), 'PROVIDER_TRUNCATED'],
    ['a connection that ends early', '', 'PROVIDER_TRUNCATED'],
    ['an end mark without a reason', 'data: [DONE]\n\n', 'PROVIDER_TRUNCATED'],
    ['an unreadable part', 'data: {"choices":[{"del\n\n', 'PROVIDER_UNAVAILABLE'],
  ])('fail after %s, although text has arrived', async (_, ending, code) => {
    const stream = readStream(bodyOf(`${text('Half')}${ending}`));
    expect((await stream.next()).value).toBe('Half');
    await expect(stream.next()).rejects.toThrow(code);
  });

  it('close the connection when nobody reads on', async () => {
    const cancel = vi.fn();
    for await (const part of readStream(bodyOf(`${text('One')}${text('Two')}${END}`, 40, cancel))) {
      expect(part).toBe('One');
      break;
    }
    expect(cancel).toHaveBeenCalledOnce();
  });
});
