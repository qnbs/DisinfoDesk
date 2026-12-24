import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '@/config/system';
import { OPENROUTER_SIGN_IN_KEY } from '@/config/storageNames';
import { finishOpenRouterSignIn, startOpenRouterSignIn } from '@/services/aiProviderService';
import { hasSignInReturn, prepareSignIn, receiveSignIn, takeSignInReturn } from '@/services/openRouter/signIn';
import { updateExecutionSettings } from '@/services/hybrid/executionAccess';
import { secureApiKeyService } from '@/services/secureApiKeyService';

const START = 1_800_000_000_000;
// Not a real key.
const KEY = `sk-or-v1-${'0'.repeat(64)}`;

async function start() {
  const url = new URL(await prepareSignIn(START));
  const { verifier } = JSON.parse(sessionStorage.getItem(OPENROUTER_SIGN_IN_KEY) ?? '{}') as { verifier: string };
  return { url, verifier, state: url.searchParams.get('state') ?? '' };
}
const comeBack = (query: string, now = START + 1000) => {
  history.replaceState(null, '', `/DisinfoDesk/?${query}`);
  receiveSignIn(now);
};

beforeEach(() => {
  sessionStorage.clear();
  history.replaceState(null, '', '/DisinfoDesk/#/settings');
});
afterEach(() => {
  takeSignInReturn();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the sign-in at OpenRouter', () => {
  it('sends only the hash of the secret and comes back to the folder of the app', async () => {
    const { url, verifier } = await start();
    expect(url.origin + url.pathname).toBe('https://openrouter.ai/auth');
    expect(url.searchParams.get('callback_url')).toBe(`${location.origin}/DisinfoDesk/`);
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toBe(createHash('sha256').update(verifier).digest('base64url'));
    expect(url.href).not.toContain(verifier);
    expect(verifier).toMatch(/^[\w-]{43}$/);
  });

  it('takes the code out of the address and hands it out once', async () => {
    const { verifier, state } = await start();
    comeBack(`code=abc&state=${state}`);
    expect(location.search).toBe('');
    expect(location.hash).toBe('#/settings');
    expect(sessionStorage.getItem(OPENROUTER_SIGN_IN_KEY)).toBeNull();
    expect(hasSignInReturn()).toBe(true);
    expect(takeSignInReturn()).toEqual({ code: 'abc', verifier });
    expect(takeSignInReturn()).toBeNull();
  });

  it('refuses a code with another state, without an attempt, or after ten minutes, and cleans the address', async () => {
    await start();
    comeBack('code=abc&state=other');
    expect(takeSignInReturn()).toBe('foreign');
    comeBack('code=abc&state=');
    expect(takeSignInReturn()).toBe('foreign');
    const { state } = await start();
    comeBack(`code=abc&state=${state}`, START + 10 * 60_000);
    expect(takeSignInReturn()).toBe('foreign');
    expect(location.search).toBe('');
  });

  it('leaves every other address alone', () => {
    comeBack('source=pwa');
    expect(hasSignInReturn()).toBe(false);
    expect(location.search).toBe('?source=pwa');
  });

  it('leaves for OpenRouter, but not in a mode that forbids it', async () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { origin: 'https://example.org', pathname: '/DisinfoDesk/', assign });
    await startOpenRouterSignIn();
    expect(assign).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/^https:\/\/openrouter\.ai\/auth\?callback_url=https%3A%2F%2Fexample\.org%2FDisinfoDesk%2F&/));
    updateExecutionSettings({ ...DEFAULT_SETTINGS, hybridExecutionMode: 'heuristics-only' });
    const network = vi.fn();
    vi.stubGlobal('fetch', network);
    await expect(startOpenRouterSignIn()).rejects.toThrow('AI_POLICY_UNAVAILABLE');
    await expect(finishOpenRouterSignIn({ code: 'abc', verifier: 'secret' })).rejects.toThrow('AI_POLICY_UNAVAILABLE');
    expect(assign).toHaveBeenCalledOnce();
    expect(network).not.toHaveBeenCalled();
    updateExecutionSettings(DEFAULT_SETTINGS);
  });

  it('exchanges the code and stores the key; nothing is stored for any other answer', async () => {
    const network = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(JSON.stringify({ key: KEY })));
    vi.stubGlobal('fetch', network);
    const store = vi.spyOn(secureApiKeyService, 'setProviderKey').mockResolvedValue();
    await finishOpenRouterSignIn({ code: 'abc', verifier: 'secret' });
    const [url, init] = network.mock.calls[0];
    expect(url).toBe('https://openrouter.ai/api/v1/auth/keys');
    expect(JSON.parse(String(init?.body))).toEqual({ code: 'abc', code_verifier: 'secret', code_challenge_method: 'S256' });
    expect(new Headers(init?.headers).has('Authorization')).toBe(false);
    expect(store).toHaveBeenCalledExactlyOnceWith('openrouter', KEY);
    const broken = new Response(null, { status: 403 });
    vi.spyOn(broken, 'text').mockRejectedValue(new Error('aborted'));
    network.mockResolvedValueOnce(broken);
    await expect(finishOpenRouterSignIn({ code: 'abc', verifier: 'secret' })).rejects.toThrow();
    network.mockResolvedValueOnce(new Response(JSON.stringify({ key: 'something else' })));
    await expect(finishOpenRouterSignIn({ code: 'abc', verifier: 'secret' })).rejects.toThrow('PROVIDER_KEY_REJECTED');
    expect(store).toHaveBeenCalledOnce();
  });
});
