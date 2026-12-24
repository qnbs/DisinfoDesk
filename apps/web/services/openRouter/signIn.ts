/**
 * Sign-in at OpenRouter instead of copying a key (OAuth with PKCE, S256): the page goes to OpenRouter and comes back
 * with a code. The code is useless without the secret that never left this tab. No request here: aiProviderService.ts.
 */
import { OPENROUTER_SIGN_IN_KEY } from '../../config/storageNames';

const AUTH_URL = 'https://openrouter.ai/auth';
/** OpenRouter accepts a code for ten minutes. */
const MAX_AGE_MS = 10 * 60_000;

interface Attempt {
  verifier: string;
  state: string;
  startedAt: number;
}

export interface SignInAnswer {
  code: string;
  verifier: string;
}

/** What came back: a usable answer, or one that does not belong to an attempt of this tab. */
export type SignInReturn = SignInAnswer | 'foreign';

let pending: SignInReturn | null = null;

const base64Url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const randomText = (): string => base64Url(crypto.getRandomValues(new Uint8Array(32)));

/** The desktop app has no address OpenRouter could come back to, and without a secure page there is no encryption. */
export const canSignIn = (): boolean => window.isSecureContext && !('__TAURI_INTERNALS__' in window);

/** The address to go to. The attempt is kept in this tab only. */
export async function prepareSignIn(now = Date.now()): Promise<string> {
  const attempt: Attempt = { verifier: randomText(), state: randomText(), startedAt: now };
  sessionStorage.setItem(OPENROUTER_SIGN_IN_KEY, JSON.stringify(attempt));
  const challenge = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(attempt.verifier));
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    callback_url: `${location.origin}${location.pathname}`,
    code_challenge: base64Url(new Uint8Array(challenge)),
    code_challenge_method: 'S256',
    state: attempt.state,
  }).toString();
  return url.href;
}

function takeAttempt(): Attempt | null {
  try {
    const stored = sessionStorage.getItem(OPENROUTER_SIGN_IN_KEY);
    sessionStorage.removeItem(OPENROUTER_SIGN_IN_KEY);
    return JSON.parse(stored ?? 'null') as Attempt | null;
  } catch {
    return null;
  }
}

/**
 * Runs before the router reads the address: takes the code out of the address, so that it is neither in the history
 * nor copied with the address, and opens the settings.
 */
export function receiveSignIn(now = Date.now()): void {
  const parameters = new URLSearchParams(location.search);
  const code = parameters.get('code');
  if (!code) return;
  history.replaceState(null, '', `${location.pathname}#/settings`);
  const attempt = takeAttempt();
  const age = now - (attempt?.startedAt ?? 0);
  const ours = attempt !== null && attempt.state === parameters.get('state') && age >= 0 && age < MAX_AGE_MS;
  pending = ours ? { code, verifier: attempt.verifier } : 'foreign';
}

export const hasSignInReturn = (): boolean => pending !== null;

/** Hands out the answer once; a code works only once as well. */
export function takeSignInReturn(): SignInReturn | null {
  const answer = pending;
  pending = null;
  return answer;
}

/** The key in the answer to the exchange, or an empty text. */
export function keyOf(answer: unknown): string {
  const { key } = (answer ?? {}) as { key?: unknown };
  return typeof key === 'string' ? key : '';
}
