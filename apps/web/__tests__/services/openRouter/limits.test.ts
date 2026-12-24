import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OPENROUTER_PAUSE_KEY } from '@/config/storageNames';
import { endPause, PAUSE_MS, pausedUntil, sendWithinLimits } from '@/services/openRouter/limits';

const NOW = Date.parse('2026-12-23T12:00:00Z');
const answer = (status: number, headers: Record<string, string> = {}) => new Response('{}', { status, headers });
const signal = () => new AbortController().signal;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  endPause();
});
afterEach(() => {
  vi.useRealTimers();
  endPause();
});

describe('limits of OpenRouter', () => {
  it.each([['2', 2000], [new Date(NOW + 3000).toUTCString(), 3000]])('repeats once after the time the server names (%s)', async (value, ms) => {
    const send = vi.fn().mockResolvedValueOnce(answer(429, { 'Retry-After': value })).mockResolvedValueOnce(answer(200));
    const result = sendWithinLimits(send, signal());
    await vi.advanceTimersByTimeAsync(ms - 1);
    expect(send).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);
    expect((await result).status).toBe(200);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['no time is named', 429, {}],
    ['the time is too long', 429, { 'Retry-After': '3600' }],
    ['the server forbids it', 503, { 'Retry-After': '1', 'X-Should-Retry': 'false' }],
    ['credit is missing', 402, { 'Retry-After': '1' }],
  ])('does not repeat if %s', async (_, status, headers) => {
    const send = vi.fn().mockResolvedValue(answer(status, headers));
    expect((await sendWithinLimits(send, signal())).status).toBe(status);
    expect(send).toHaveBeenCalledOnce();
  });

  it('stops waiting when the user cancels', async () => {
    const send = vi.fn().mockResolvedValue(answer(429, { 'Retry-After': '10' }));
    const controller = new AbortController();
    const result = sendWithinLimits(send, controller.signal);
    const refused = expect(result).rejects.toMatchObject({ name: 'AbortError' });
    await vi.advanceTimersByTimeAsync(1000);
    controller.abort();
    await refused;
    await vi.advanceTimersByTimeAsync(20_000);
    expect(send).toHaveBeenCalledOnce();
  });

  it('pauses for five minutes after three refusals in a row and sends nothing meanwhile', async () => {
    const send = vi.fn().mockImplementation(async () => answer(429));
    for (let i = 0; i < 3; i += 1) await sendWithinLimits(send, signal());
    expect(pausedUntil()).toBe(NOW + PAUSE_MS);
    await expect(sendWithinLimits(send, signal())).rejects.toThrow('PROVIDER_PAUSED');
    expect(send).toHaveBeenCalledTimes(3);
    vi.setSystemTime(NOW + PAUSE_MS);
    expect(pausedUntil()).toBeNull();
  });

  it('counts a request once, even if it was repeated or cancelled while waiting', async () => {
    const send = vi.fn().mockImplementation(async () => answer(429, { 'Retry-After': '1' }));
    const ask = async (request: Promise<unknown>) => {
      const done = request.catch(() => undefined);
      await vi.advanceTimersByTimeAsync(1000);
      await done;
    };
    await ask(sendWithinLimits(send, signal()));
    expect(send).toHaveBeenCalledTimes(2);
    const cancelled = new AbortController();
    const second = sendWithinLimits(send, cancelled.signal);
    setTimeout(() => cancelled.abort(), 500);
    await ask(second);
    expect(pausedUntil()).toBeNull();
    await ask(sendWithinLimits(send, signal()));
    expect(pausedUntil()).not.toBeNull();
  });

  it('forgets earlier refusals if the repetition succeeds', async () => {
    const refuse = async () => answer(429);
    await sendWithinLimits(refuse, signal());
    await sendWithinLimits(refuse, signal());
    const send = vi.fn().mockResolvedValueOnce(answer(429, { 'Retry-After': '0' })).mockResolvedValueOnce(answer(200));
    const result = sendWithinLimits(send, signal());
    await vi.advanceTimersByTimeAsync(0);
    expect((await result).status).toBe(200);
    await sendWithinLimits(refuse, signal());
    expect(pausedUntil()).toBeNull();
  });

  it('pauses in this tab if the pause cannot be stored', async () => {
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const send = vi.fn().mockImplementation(async () => answer(429));
    for (let i = 0; i < 3; i += 1) await sendWithinLimits(send, signal());
    full.mockRestore();
    expect(pausedUntil()).toBe(NOW + PAUSE_MS);
    endPause();
    expect(pausedUntil()).toBeNull();
  });

  it('counts only refusals in a row', async () => {
    for (const status of [429, 429, 200, 429, 429]) await sendWithinLimits(async () => answer(status), signal());
    expect(pausedUntil()).toBeNull();
  });

  it('keeps the pause after a restart until it is ended by hand', async () => {
    localStorage.setItem(OPENROUTER_PAUSE_KEY, String(NOW + 60_000));
    vi.resetModules();
    const restarted = await import('@/services/openRouter/limits');
    expect(restarted.pausedUntil()).toBe(NOW + 60_000);
    restarted.endPause();
    expect(restarted.pausedUntil()).toBeNull();
    expect(localStorage.getItem(OPENROUTER_PAUSE_KEY)).toBeNull();
  });

  it.each(['nonsense', String(NOW + PAUSE_MS + 1), String(NOW - 1)])('ignores the stored value %s', (value) => {
    localStorage.setItem(OPENROUTER_PAUSE_KEY, value);
    expect(pausedUntil()).toBeNull();
  });
});
