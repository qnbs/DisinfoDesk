/**
 * Limits of OpenRouter: one repetition if the server names a short waiting time, and a pause after repeated
 * refusals. Only the end of the pause is stored, so it survives a restart; "Delete all data" removes it.
 */
import { OPENROUTER_PAUSE_KEY } from '../../config/storageNames';

export const PAUSE_MS = 5 * 60_000;
const REFUSALS_BEFORE_PAUSE = 3;
const MAX_WAIT_MS = 15_000;
const REPEATABLE: ReadonlySet<number> = new Set([429, 502, 503]);

let refusals = 0;
/** Only set if the pause could not be stored; it then counts for this tab. */
let pauseEnd = 0;

function storedEnd(): number {
  try {
    return Number(localStorage.getItem(OPENROUTER_PAUSE_KEY)) || pauseEnd;
  } catch {
    return pauseEnd;
  }
}

/** The end of the pause in milliseconds since 1970, or null. A clock that was set back cannot prolong it. */
export function pausedUntil(now = Date.now()): number | null {
  const end = storedEnd();
  return end > now && end <= now + PAUSE_MS ? end : null;
}

export function endPause(): void {
  refusals = 0;
  pauseEnd = 0;
  try {
    localStorage.removeItem(OPENROUTER_PAUSE_KEY);
  } catch {
    // Nothing was stored.
  }
}

function countRefusal(): void {
  refusals += 1;
  if (refusals < REFUSALS_BEFORE_PAUSE) return;
  refusals = 0;
  const end = Date.now() + PAUSE_MS;
  try {
    localStorage.setItem(OPENROUTER_PAUSE_KEY, String(end));
  } catch {
    // Storage can be full, though reading still works.
    pauseEnd = end;
  }
}

/** `Retry-After` is a number of seconds or a date. */
function waitingTime(value: string | null): number | null {
  if (!value) return null;
  const ms = /^\d+(\.\d+)?$/.test(value.trim()) ? Number(value) * 1000 : Date.parse(value) - Date.now();
  return Number.isNaN(ms) ? null : Math.max(0, ms);
}

/** Null if a repetition is not allowed, would take too long, or has no time named by the server. */
function repeatAfter({ status, headers }: Response): number | null {
  if (!REPEATABLE.has(status) || headers.get('X-Should-Retry') === 'false') return null;
  const ms = waitingTime(headers.get('Retry-After'));
  return ms !== null && ms <= MAX_WAIT_MS ? ms : null;
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop);
      resolve();
    }, ms);
    signal.addEventListener('abort', stop, { once: true });
  });
}

function count(response: Response): void {
  if (response.status === 429) countRefusal();
  else if (response.ok) refusals = 0;
}

/** Sends a request, at most twice. Nothing has been shown yet at this point, so a repetition cannot double any text. */
export async function sendWithinLimits(send: () => Promise<Response>, signal: AbortSignal): Promise<Response> {
  signal.throwIfAborted();
  if (pausedUntil()) throw new Error('PROVIDER_PAUSED');
  let response = await send();
  try {
    const ms = repeatAfter(response);
    if (ms !== null && !pausedUntil()) {
      await response.body?.cancel();
      signal.throwIfAborted();
      await wait(ms, signal);
      response = await send();
    }
    return response;
  } finally {
    // Once for both attempts: the user asked for one answer.
    count(response);
  }
}
