import { expect, test, type BrowserContext, type Page, type Route } from '@playwright/test';
import { access, readFile } from 'node:fs/promises';
import { isAbsolute, resolve, sep } from 'node:path';
import { dismissOnboarding } from '../e2e/onboarding';
import { legacyV6Profile as profile } from './legacy-v6-profile.mjs';

const previousReleaseRoot = process.env.UPGRADE_FROM_WEB_ROOT;
if (!previousReleaseRoot) throw new Error('UPGRADE_FROM_WEB_ROOT must point to the extracted web-root asset of a release.');

const previousVersion = process.env.UPGRADE_FROM_VERSION;
if (!previousVersion) throw new Error('UPGRADE_FROM_VERSION must name the release, for example 2.1.0.');

const FAVORITE_ADD = /favoriten hinzuf|add to favorites/i;
const FAVORITE_REMOVE = /favoriten entf|remove from favorites/i;

test.use({
  serviceWorkers: 'block',
  viewport: { width: 1440, height: 900 },
});

interface PreviousBundle {
  root: string;
  rootPath: string;
}

interface BlockedCrossOriginRequest {
  phase: 'previous-release' | 'candidate';
  method: string;
  origin: string;
  path: string;
  resourceType: string;
}

/** The old release looks for Ollama and sends it the question; the candidate sends nothing by itself. */
function expectOnlyOllamaRequests(requests: BlockedCrossOriginRequest[]) {
  const expected = [
    'previous-release|GET|http://localhost:11434|/api/tags|fetch',
    'previous-release|POST|http://localhost:11434|/v1/chat/completions|fetch',
  ];
  const actual = requests.map((request) =>
    [request.phase, request.method, request.origin, request.path, request.resourceType].join('|'),
  );
  expect(actual.filter((request) => !expected.includes(request))).toEqual([]);
  expect(actual).toContain(expected[1]);
}

/** The sections of the settings were buttons in v2.1.0-rc.2 and are tabs since v2.1.0. */
async function openIntelligenceSettings(page: Page) {
  const name = /Intelligence|Intelligenz/i;
  await page.getByRole('tab', { name }).or(page.getByRole('button', { name })).click();
}

const QUESTION = 'Synthetic question about the moon landing';

/** Leaves a question and the failure of the unreachable Ollama in the stored chat. */
async function askInOldRelease(page: Page) {
  const previousMarker = await stableAppStateMarker(page, 'persist:ui_state', null, false);
  const input = page.locator('#main-content input[type="text"]');
  await input.fill(QUESTION);
  await input.press('Enter');
  await expect(page.getByText(QUESTION, { exact: true })).toBeVisible();
  await expect(input).toBeEnabled();
  await stableAppStateMarker(page, 'persist:ui_state', previousMarker, true);
}

function belongsToPreviousBundle(url: URL, bundle: PreviousBundle) {
  return url.pathname.startsWith(bundle.rootPath) || url.pathname.startsWith('/assets/');
}

async function fulfillPreviousBundleRequest(route: Route, bundle: PreviousBundle, url: URL) {
  const requestPath = decodeURIComponent(
    url.pathname.startsWith(bundle.rootPath) ? url.pathname.slice(bundle.rootPath.length) : url.pathname.slice(1),
  );
  const file = resolve(bundle.root, requestPath || 'index.html');
  if (file !== bundle.root && !file.startsWith(`${bundle.root}${sep}`)) {
    await route.abort();
    return;
  }
  try {
    await route.fulfill({ path: file, headers: { 'cache-control': 'no-store' } });
  } catch {
    await route.fulfill({ status: 404, body: 'Not found in the previous release bundle.' });
  }
}

async function handleUpgradeRequest(
  route: Route,
  options: {
    base: URL;
    previousBundle: PreviousBundle;
    servingOldBundle: boolean;
    blockedCrossOriginRequests: BlockedCrossOriginRequest[];
  },
) {
  const url = new URL(route.request().url());
  if (url.origin !== options.base.origin) {
    const request = route.request();
    options.blockedCrossOriginRequests.push({
      phase: options.servingOldBundle ? 'previous-release' : 'candidate',
      method: request.method(),
      origin: url.origin,
      path: url.pathname,
      resourceType: request.resourceType(),
    });
    await route.abort();
    return;
  }
  if (options.servingOldBundle && belongsToPreviousBundle(url, options.previousBundle)) {
    await fulfillPreviousBundleRequest(route, options.previousBundle, url);
    return;
  }
  await route.continue();
}

async function serveOldReleaseThenCandidate(context: BrowserContext, page: Page, baseURL: string) {
  const base = new URL(baseURL);
  const previousBundle = { root: resolve(previousReleaseRoot!), rootPath: base.pathname };
  const state = {
    base,
    previousBundle,
    servingOldBundle: true,
    blockedCrossOriginRequests: [] as BlockedCrossOriginRequest[],
  };

  await access(resolve(previousBundle.root, 'index.html'));
  await context.route('**/*', (route) => handleUpgradeRequest(route, state));

  return {
    blockedCrossOriginRequests: state.blockedCrossOriginRequests,
    useCandidate: async () => {
      state.servingOldBundle = false;
      await page.close();
      return context.newPage();
    },
  };
}

async function appStateMarker(page: Page, key: string): Promise<string | null> {
  return page.evaluate(
    (recordKey) =>
      new Promise<string | null>((resolve) => {
        const request = indexedDB.open('DisinfoDesk_Vault');
        request.onerror = () => resolve(null);
        request.onsuccess = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains('app_state')) {
            db.close();
            resolve(null);
            return;
          }
          const read = db.transaction('app_state').objectStore('app_state').get(recordKey);
          read.onerror = () => {
            db.close();
            resolve(null);
          };
          read.onsuccess = () => {
            db.close();
            const record = read.result as
              | { isEncrypted?: boolean; iv?: ArrayBuffer; cipher?: ArrayBuffer; timestamp?: number }
              | undefined;
            if (!record?.isEncrypted) {
              resolve(null);
              return;
            }
            if (!(record.iv instanceof ArrayBuffer)) {
              resolve(null);
              return;
            }
            if (!(record.cipher instanceof ArrayBuffer)) {
              resolve(null);
              return;
            }
            const iv = Array.from(new Uint8Array(record.iv)).join('.');
            resolve(`${record.timestamp ?? ''}:${iv}:${record.cipher.byteLength}`);
          };
        };
      }),
    key,
  );
}

async function stableAppStateMarker(page: Page, key: string, previous: string | null, waitForChange: boolean) {
  let last: string | null = null;
  let unchangedReads = 0;
  await expect
    .poll(async () => {
      const current = await appStateMarker(page, key);
      if (current !== last) {
        last = current;
        unchangedReads = 0;
        return false;
      }
      unchangedReads += 1;
      if (unchangedReads < 4) return false;
      if (!waitForChange) return true;
      if (current === null) return false;
      if (current === previous) return false;
      return true;
    }, { timeout: 15_000, intervals: [250] })
    .toBe(true);
  return last;
}

/** Releases before v2.2.0 have an older privacy notice, so the candidate asks again. */
const HAS_OLDER_PRIVACY_NOTICE = ['2.1.0-rc.2', '2.1.0'].includes(previousVersion);

async function renewPrivacyConsent(page: Page) {
  const privacy = page.getByRole('dialog', { name: /^(Privacy|Datenschutz)$/ });
  if (!HAS_OLDER_PRIVACY_NOTICE) {
    await expect(page.locator('#main-content h1')).toBeVisible();
    await expect(privacy).toBeHidden();
    return;
  }
  await expect(privacy).toBeVisible();
  const initialize = privacy.getByRole('button', { name: /^Initiali[sz]/ });
  await expect(initialize).toBeDisabled();
  await privacy.getByRole('checkbox').check();
  await initialize.click();
  await expect(privacy).toBeHidden();
}

/** The candidate shows its news once, unless its version has not been raised yet. */
async function dismissReleaseNotes(page: Page) {
  const dialog = page.locator('dialog[aria-labelledby="whats-new-modal-title"]');
  const { version } = JSON.parse(await readFile('package.json', 'utf8')) as { version: string };
  if (version === previousVersion) {
    await expect(dialog).toBeHidden();
    return;
  }
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: /Got It|Verstanden/i }).click();
  await expect(dialog).toBeHidden();
}

async function seedLegacyData(page: Page) {
  await page.evaluate(
    async ({ analysis, keyRecord }) => {
      const openVault = () =>
        new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('DisinfoDesk_Vault');
          request.onerror = () => reject(request.error);
          request.onsuccess = () => resolve(request.result);
        });
      const vault = await openVault();
      if (!vault.objectStoreNames.contains('analyses')) throw new Error('Missing released analyses store.');

      const keyDatabase = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('DisinfoDesk_CryptoKeys', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
      });
      if (!keyDatabase.objectStoreNames.contains('keys')) throw new Error('Missing released encryption-key store.');
      const masterKey = await new Promise<CryptoKey | JsonWebKey>((resolve, reject) => {
        const request = keyDatabase.transaction('keys').objectStore('keys').get('master_encryption_key');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
      });
      keyDatabase.close();
      const cryptoKey =
        masterKey instanceof CryptoKey
          ? masterKey
          : await crypto.subtle.importKey('jwk', masterKey, { name: 'AES-GCM' }, false, ['encrypt']);
      const encryptedPayload = await new Response(
        new Blob([JSON.stringify({ ...analysis, expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000 })])
          .stream()
          .pipeThrough(new CompressionStream('gzip')),
      ).arrayBuffer();
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cryptoKey, encryptedPayload);
      const transaction = vault.transaction('analyses', 'readwrite');
      transaction.objectStore('analyses').put({
        id: analysis.id,
        timestamp: analysis.timestamp,
        expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
        iv: iv.buffer,
        cipher,
        isEncrypted: true,
      });
      await new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error ?? new Error('Synthetic fixture transaction aborted.'));
      });
      vault.close();

      const openKeys = () =>
        new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('DisinfoDesk_KeyVault', 1);
          request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains('secure_secrets')) {
              request.result.createObjectStore('secure_secrets', { keyPath: 'id' });
            }
          };
          request.onerror = () => reject(request.error);
          request.onsuccess = () => resolve(request.result);
        });
      const keyVault = await openKeys();
      if (!keyVault.objectStoreNames.contains('secure_secrets')) throw new Error('Missing released KeyVault store.');
      const wrappingMaterial = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
      const wrappingJwk = await crypto.subtle.exportKey('jwk', wrappingMaterial);
      const wrappingKey = await crypto.subtle.importKey('jwk', wrappingJwk, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
      const secretIv = crypto.getRandomValues(new Uint8Array(12));
      const secretCipher = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: secretIv },
        wrappingKey,
        new TextEncoder().encode(keyRecord.value),
      );
      const keyTransaction = keyVault.transaction('secure_secrets', 'readwrite');
      keyTransaction.objectStore('secure_secrets').put({ id: 'gemini_wrap_key_jwk', value: JSON.stringify(wrappingJwk) });
      keyTransaction.objectStore('secure_secrets').put({
        id: keyRecord.id,
        value: JSON.stringify({ iv: Array.from(secretIv), data: Array.from(new Uint8Array(secretCipher)) }),
      });
      await new Promise<void>((resolve, reject) => {
        keyTransaction.oncomplete = () => resolve();
        keyTransaction.onerror = () => reject(keyTransaction.error);
        keyTransaction.onabort = () => reject(keyTransaction.error ?? new Error('Synthetic KeyVault transaction aborted.'));
      });
      keyVault.close();
    },
    {
      analysis: profile.analysis,
      keyRecord: profile.keyRecord,
    },
  );
}

async function readSyntheticKey(page: Page) {
  return page.evaluate(
    async () => {
      const { secretRecord, wrappingRecord } = await new Promise<{
        secretRecord?: { id: string; value: string };
        wrappingRecord?: { value: CryptoKey | string };
      }>((resolve, reject) => {
        const request = indexedDB.open('DisinfoDesk_KeyVault');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains('secure_secrets')) {
            db.close();
            resolve({});
            return;
          }
          const store = db.transaction('secure_secrets').objectStore('secure_secrets');
          const secretRead = store.get('xai_api_key');
          const wrappingRead = store.get('gemini_wrap_key_jwk');
          secretRead.onerror = () => reject(secretRead.error);
          wrappingRead.onerror = () => reject(wrappingRead.error);
          let completeReads = 0;
          const records: { secretRecord?: { id: string; value: string }; wrappingRecord?: { value: CryptoKey | string } } = {};
          const finish = () => {
            completeReads += 1;
            if (completeReads === 2) {
              db.close();
              resolve(records);
            }
          };
          secretRead.onsuccess = () => { records.secretRecord = secretRead.result; finish(); };
          wrappingRead.onsuccess = () => { records.wrappingRecord = wrappingRead.result; finish(); };
        };
      });
      if (!secretRecord || !wrappingRecord) return null;
      const storedKey = wrappingRecord.value;
      const wrappingKey =
        storedKey instanceof CryptoKey
          ? storedKey
          : await crypto.subtle.importKey('jwk', JSON.parse(storedKey), { name: 'AES-GCM' }, false, ['decrypt']);
      const encrypted = JSON.parse(secretRecord.value) as { iv: number[]; data: number[] };
      const plaintext = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: new Uint8Array(encrypted.iv) },
        wrappingKey,
        new Uint8Array(encrypted.data),
      );
      return { id: secretRecord.id, value: new TextDecoder().decode(plaintext) };
    },
  );
}

test('upgrades the browser profile of a release without losing synthetic user data', async ({ page, context, baseURL }) => {
  expect(isAbsolute(previousReleaseRoot!)).toBe(true);
  const transition = await serveOldReleaseThenCandidate(context, page, baseURL!);
  await page.goto(baseURL!);

  await dismissOnboarding(page);
  await page.goto(`${baseURL}#/settings`);
  await openIntelligenceSettings(page);
  const previousSettingsMarker = await stableAppStateMarker(page, 'persist:root_settings', null, false);
  const previousOllama = page.getByRole('button', { name: /Ollama \(Local\)/ });
  await previousOllama.click();
  await expect(previousOllama).toHaveClass(/border-green-400\/60/);
  await expect(page.locator('input[type="url"]')).toHaveValue(/localhost:11434/);
  await stableAppStateMarker(page, 'persist:root_settings', previousSettingsMarker, true);
  await page.reload();
  await page.goto(`${baseURL}#/settings`);
  await openIntelligenceSettings(page);
  await expect(page.getByRole('button', { name: /Ollama \(Local\)/ })).toHaveClass(/border-green-400\/60/);
  await expect(page.locator('input[type="url"]')).toHaveValue('http://localhost:11434');

  await page.goto(`${baseURL}#/archive`);
  const addFavorite = page.getByRole('button', { name: FAVORITE_ADD }).first();
  await expect(addFavorite).toBeVisible();
  const previousFavoriteMarker = await stableAppStateMarker(page, 'persist:theory_data', null, false);
  await addFavorite.click();
  await expect(page.getByRole('button', { name: FAVORITE_REMOVE })).toHaveCount(1);
  await stableAppStateMarker(page, 'persist:theory_data', previousFavoriteMarker, true);

  await page.goto(`${baseURL}#/chat`);
  await askInOldRelease(page);

  await seedLegacyData(page);
  const upgraded = await transition.useCandidate();
  await upgraded.goto(baseURL!);
  await expect(upgraded.locator('#root')).not.toBeEmpty();
  await renewPrivacyConsent(upgraded);
  await dismissReleaseNotes(upgraded);
  await upgraded.goto(`${baseURL}#/settings`);
  await openIntelligenceSettings(upgraded);

  const ollama = upgraded.getByRole('button', { name: /Ollama \(Local\)/ });
  await expect(ollama).toBeVisible();
  await expect(ollama).toHaveClass(/border-green-400\/60/);
  await expect(upgraded.locator('input[type="url"]')).toHaveValue('http://localhost:11434');
  const selectedProvider = upgraded.getByRole('button', { name: /Selected Provider|Gewählter Anbieter/ });
  await expect(selectedProvider).toHaveAttribute('aria-pressed', 'true');

  await upgraded.reload();
  await openIntelligenceSettings(upgraded);
  await expect(upgraded.getByRole('button', { name: /Ollama \(Local\)/ })).toHaveClass(/border-green-400\/60/);
  await expect(upgraded.locator('input[type="url"]')).toHaveValue('http://localhost:11434');
  await expect(upgraded.getByRole('button', { name: /Selected Provider|Gewählter Anbieter/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await upgraded.goto(`${baseURL}#/archive`);
  await expect(upgraded.getByRole('button', { name: FAVORITE_REMOVE })).toHaveCount(1);

  await upgraded.goto(`${baseURL}#/chat`);
  await expect(upgraded.getByText(QUESTION, { exact: true })).toBeVisible();

  await upgraded.goto(`${baseURL}#/analyses`);
  await expect(upgraded.getByText('Moon Landing Hoax', { exact: true })).toBeVisible();
  const downloadPromise = upgraded.waitForEvent('download');
  await upgraded.locator('button[aria-label$=": Moon Landing Hoax"]').first().click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.json$/i);
  const stream = await download.createReadStream();
  if (!stream) throw new Error('Could not read the exported synthetic analysis.');
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const report = JSON.parse(Buffer.concat(chunks).toString('utf8')) as { metadata?: Record<string, unknown> };
  expect(report.metadata).toMatchObject({ provider: 'xai', model: 'synthetic-fixture-model', notes: 'Synthetic upgrade fixture.' });

  expect(await readSyntheticKey(upgraded)).toEqual(profile.keyRecord);
  expectOnlyOllamaRequests(transition.blockedCrossOriginRequests);
});
