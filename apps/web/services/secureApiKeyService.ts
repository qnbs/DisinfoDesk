import { configurationNetworkAllowed, executionSignal } from './hybrid/executionAccess';
import { KeyDatabase } from './keyVault/keyDatabase';
import { ProtectedKey, type KeySlot } from './keyVault/protectedKey';
import { availableModels, type AvailableModel } from './modelLists';
import { NOT_IN_KEYS } from '../utils/redactSecrets';

/*
 * API keys, encrypted with a key that scripts cannot export. This protects against reading the
 * database files and against accidental disclosure. It does not protect against a script that runs
 * in this origin: that script can use the key (see SECURITY.md).
 */

const KEY_RECORDS: Record<string, string> = {
  gemini: 'gemini_api_key',
  xai: 'xai_api_key',
  anthropic: 'anthropic_api_key',
  openrouter: 'openrouter_api_key',
};

const MAX_ATTEMPTS = 3;

/** A hash next to the data that it describes protects nothing; earlier versions stored one. */
const OBSOLETE_HASH_RECORD = 'keyvault_integrity_hash';

interface SecretRecord {
  id: string;
  value: unknown;
}

function parseJwk(text: string): JsonWebKey | null {
  try {
    return JSON.parse(text) as JsonWebKey;
  } catch {
    return null;
  }
}

const wrappingKeySlot: KeySlot = {
  id: 'gemini_wrap_key_jwk',
  read(record) {
    const value = (record as SecretRecord | undefined)?.value;
    if (value instanceof CryptoKey) return value;
    return typeof value === 'string' ? parseJwk(value) : null;
  },
  write(store, key) {
    store.put({ id: this.id, value: key instanceof CryptoKey ? key : JSON.stringify(key) });
    store.delete(OBSOLETE_HASH_RECORD);
  },
};

const vault = new KeyDatabase('DisinfoDesk_KeyVault', 'secure_secrets', { keyPath: 'id' });
const wrappingKey = new ProtectedKey(vault, wrappingKeySlot);

async function encryptSecret(text: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await wrappingKey.load(), new TextEncoder().encode(text));
  return JSON.stringify({ iv: Array.from(iv), data: Array.from(new Uint8Array(data)) });
}

async function decryptSecret(payload: string): Promise<string> {
  const { iv, data } = JSON.parse(payload) as { iv: number[]; data: number[] };
  const text = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(iv) }, await wrappingKey.load(), new Uint8Array(data));
  return new TextDecoder().decode(text);
}

/** Another tab can have replaced the key since it was read. */
async function readSecret(payload: string): Promise<string> {
  try {
    return await decryptSecret(payload);
  } catch {
    wrappingKey.forget();
    return decryptSecret(payload);
  }
}

const recordOf = (provider: string): string | undefined => (Object.hasOwn(KEY_RECORDS, provider) ? KEY_RECORDS[provider] : undefined);

export interface KeyFormatResult {
  valid: boolean;
  error?: string;
  hint?: 'UNFAMILIAR_KEY_FORMAT';
}

/** Google does not document its key formats and has changed them, so an unknown one is only a hint: the connection test decides. */
const GEMINI_KEY_RULES: ReadonlyArray<[RegExp, KeyFormatResult]> = [
  [/^.{0,29}$/, { valid: false, error: 'KEY_TOO_SHORT' }],
  [NOT_IN_KEYS, { valid: false, error: 'INVALID_KEY_FORMAT' }],
  [/^(sk|xai)-/, { valid: false, error: 'OTHER_PROVIDER_KEY' }],
  [/^(?!AIza|AQ\.)/, { valid: true, hint: 'UNFAMILIAR_KEY_FORMAT' }],
];

const KEY_FORMATS: Readonly<Record<string, RegExp>> = {
  xai: /^xai-[A-Za-z0-9_-]{20,}$/,
  anthropic: /^sk-ant-[A-Za-z0-9_-]{20,}$/,
  openrouter: /^sk-or-[A-Za-z0-9_-]{20,}$/,
};

export const secureApiKeyService = {
  validateKeyFormat(apiKey: string, provider: string = 'gemini'): KeyFormatResult {
    const trimmed = apiKey.trim();
    if (!trimmed) return { valid: false, error: 'EMPTY_API_KEY' };
    if (trimmed.length < 10) return { valid: false, error: 'KEY_TOO_SHORT' };

    if (provider === 'gemini') {
      return GEMINI_KEY_RULES.find(([pattern]) => pattern.test(trimmed))?.[1] ?? { valid: true };
    }
    const known = KEY_FORMATS[provider]?.test(trimmed) ?? true;
    return known ? { valid: true } : { valid: false, error: 'INVALID_KEY_FORMAT' };
  },

  async testApiKey(apiKey: string): Promise<{ ok: boolean; error?: string; models?: AvailableModel[] }> {
    if (!configurationNetworkAllowed('gemini')) return { ok: false, error: 'AI_POLICY_UNAVAILABLE' };
    const signal = executionSignal(AbortSignal.timeout(10000));
    try {
      const resp = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000',
        // A header, because URLs end up in logs.
        { method: 'GET', headers: { 'x-goog-api-key': apiKey.trim() }, signal, redirect: 'error' }
      );
      if (resp.ok) {
        const models = availableModels('gemini', await resp.json());
        signal.throwIfAborted();
        return { ok: true, models };
      }
      if ([400, 401, 403].includes(resp.status)) return { ok: false, error: 'INVALID_KEY' };
      return { ok: false, error: `HTTP_${resp.status}` };
    } catch {
      return { ok: false, error: 'NETWORK_ERROR' };
    }
  },

  setApiKey(apiKey: string): Promise<void> {
    return this.setProviderKey('gemini', apiKey);
  },

  getApiKey(): Promise<string | null> {
    return this.getProviderKey('gemini');
  },

  hasApiKey(): Promise<boolean> {
    return this.hasProviderKey('gemini');
  },

  clearApiKey(): Promise<void> {
    return this.clearProviderKey('gemini');
  },

  async setProviderKey(provider: string, apiKey: string): Promise<void> {
    const id = recordOf(provider);
    if (!id) throw new Error(`Unknown provider: ${provider}`);
    const trimmed = apiKey.trim();
    if (!trimmed) throw new Error('EMPTY_API_KEY');
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const value = await encryptSecret(trimmed);
      await vault.transact<void>('readwrite', (store) => void store.put({ id, value }));
      // Another tab can have deleted the encryption key in between; then nothing could read this again.
      wrappingKey.forget();
      if ((await this.getProviderKey(provider)) === trimmed) return;
    }
    throw new Error('KEY_VAULT_UNAVAILABLE');
  },

  /** Null if there is no key, or if it cannot be decrypted and has to be entered again. */
  async getProviderKey(provider: string): Promise<string | null> {
    const id = recordOf(provider);
    const record = id && ((await vault.get(id)) as SecretRecord | undefined);
    if (!record) return null;
    try {
      return await readSecret(String(record.value));
    } catch {
      return null;
    }
  },

  async hasProviderKey(provider: string): Promise<boolean> {
    return Boolean(await this.getProviderKey(provider));
  },

  async clearProviderKey(provider: string): Promise<void> {
    const id = recordOf(provider);
    if (id) await vault.transact<void>('readwrite', (store) => void store.delete(id));
  },

  /** Deletes all API keys together with the key that encrypts them. */
  destroy(): Promise<void> {
    return wrappingKey.destroy();
  },
};
