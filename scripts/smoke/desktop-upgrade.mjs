// Installs the released Linux package, seeds a synthetic profile, upgrades it, and checks the same profile.
// Usage: xvfb-run -a node scripts/smoke/desktop-upgrade.mjs <candidate-deb> <previous-deb>
/* global Blob, CompressionStream, CryptoKey, console, crypto, document, fetch, indexedDB, location, Response, TextDecoder, TextEncoder */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { URL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { checkFirstStart, until } from './desktop-checks.mjs';
import { legacyV6Profile as profile } from '../../apps/web/e2e-release-upgrade/legacy-v6-profile.mjs';

const args = process.argv.slice(2);
if (args.length !== 2 || args.some((argument) => !argument)) {
  throw new Error('Expected both package paths.');
}
const [candidateDebPath, previousDebPath] = args;
const application = '/usr/bin/disinfodesk';
const candidateDeb = resolve(candidateDebPath);
const previousDeb = resolve(previousDebPath);
const expectedAnalysisProvenance = {
  id: 'fc_moon_1',
  title: 'Moon Landing Hoax',
  notes: 'Synthetic upgrade fixture.',
  origin: { provider: 'xai', model: 'synthetic-fixture-model', promptVersion: 2, retrieved: false },
};
const runnerTemp = process.env.RUNNER_TEMP;
if (!runnerTemp) throw new Error('RUNNER_TEMP is required to isolate the upgrade profile.');
const profileHome = mkdtempSync(join(resolve(runnerTemp), 'disinfodesk-upgrade-home-'));
const profileDirectories = {
  HOME: profileHome,
  XDG_CONFIG_HOME: resolve(profileHome, '.config'),
  XDG_DATA_HOME: resolve(profileHome, '.local/share'),
  XDG_CACHE_HOME: resolve(profileHome, '.cache'),
  XDG_STATE_HOME: resolve(profileHome, '.local/state'),
};
for (const directory of Object.values(profileDirectories)) mkdirSync(directory, { recursive: true });
Object.assign(process.env, profileDirectories);
const packageField = (packagePath, field) =>
  spawnSync('dpkg-deb', ['-f', packagePath, field], { encoding: 'utf8' }).stdout.trim();
const packageName = packageField(candidateDeb, 'Package');
const previousPackageName = packageField(previousDeb, 'Package');
const candidateVersion = packageField(candidateDeb, 'Version');
const previousVersion = packageField(previousDeb, 'Version');
const expectedVersion = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;
if (!packageName || packageName !== previousPackageName) throw new Error('The previous and candidate package names do not match.');
if (!['2.1.0-rc.2', '2.1.0', '2.2.0', '2.3.0'].includes(previousVersion)) throw new Error(`Unexpected previous package version: ${previousVersion}`);
if (candidateVersion !== expectedVersion) throw new Error(`Candidate package version ${candidateVersion} does not match ${expectedVersion}.`);
const installedPackage = spawnSync('dpkg-query', ['-W', '-f=${Version}', packageName], { encoding: 'utf8' });
if (installedPackage.status === 0) {
  throw new Error(`Refusing to remove the pre-existing ${packageName} ${installedPackage.stdout.trim()} installation.`);
}
const driver = spawn('tauri-driver', [], { stdio: 'inherit' });

async function call(method, path, body, signal) {
  const response = await fetch(`http://127.0.0.1:4444${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  const { value } = await response.json();
  if (!response.ok) throw new Error(`${method} ${path}: ${value?.error} ${value?.message}`);
  return value;
}

function run(command, args) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    env: { ...process.env, DEBIAN_FRONTEND: 'noninteractive' },
  });
  if (result.status !== 0) throw new Error(`${command} exited with status ${result.status}`);
}

function install(packagePath) {
  run('sudo', ['apt-get', '--allow-downgrades', 'install', '-y', '--no-install-recommends', packagePath]);
}

function screenshot(name) {
  mkdirSync('desktop-smoke', { recursive: true });
  spawnSync('import', ['-window', 'root', `desktop-smoke/${name}.png`]);
}

function browserFailureMessage(result) {
  if (result === null) return undefined;
  if (typeof result !== 'object') return undefined;
  if (!('failed' in result)) return undefined;
  if (typeof result.failed !== 'string') return undefined;
  return result.failed;
}

async function createSession() {
  const { sessionId } = await call(
    'POST',
    '/session',
    { capabilities: { alwaysMatch: { 'tauri:options': { application } } } },
    globalThis.AbortSignal.timeout(120_000),
  );
  return sessionId;
}

function createInPage(sessionId) {
  return async (fn, arg = null) => {
    const result = await call('POST', `/session/${sessionId}/execute/async`, {
      script: `const [arg, done] = arguments; Promise.resolve((${fn})(arg)).then(done, (e) => done({ failed: String(e) }));`,
      args: [arg],
    });
    const failure = browserFailureMessage(result);
    if (failure !== undefined) {
      throw new Error(`Browser rehearsal failed: ${failure}`);
    }
    return result;
  };
}

async function withSession(name, execute) {
  const sessionId = await createSession();
  try {
    await execute(createInPage(sessionId));
  } finally {
    screenshot(name);
    await call('DELETE', `/session/${sessionId}`);
  }
}

const visitArchive = () => {
  location.hash = '#/archive';
  return true;
};

const addFavorite = () => {
  const add = [...document.querySelectorAll('button')].find((button) =>
    /favoriten hinzuf|add to favorites/i.test(`${button.getAttribute('aria-label') ?? ''} ${button.textContent ?? ''}`),
  );
  if (!add) return false;
  add.click();
  return true;
};

const favoriteStateMarker = () =>
  new Promise((resolve) => {
    const request = indexedDB.open('DisinfoDesk_Vault');
    request.onerror = () => resolve(null);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('app_state')) {
        db.close();
        resolve(null);
        return;
      }
      const read = db.transaction('app_state').objectStore('app_state').get('persist:theory_data');
      read.onerror = () => { db.close(); resolve(null); };
      read.onsuccess = () => {
        db.close();
        const record = read.result;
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
  });

async function stableFavoriteStateMarker(inPage, previous = undefined) {
  let last;
  let unchangedReads = 0;
  const settled = await until('favorite storage settled', async () => {
    const current = await inPage(favoriteStateMarker);
    if (current !== last) {
      last = current;
      unchangedReads = 0;
      return false;
    }
    unchangedReads += 1;
    if (unchangedReads < 4) return false;
    if (previous === undefined) return { marker: current };
    if (current === null) return false;
    if (current === previous) return false;
    return { marker: current };
  });
  return settled.marker;
}

const seedProfile = async (fixture) => {
  const openVault = () =>
    new Promise((resolve, reject) => {
      const request = indexedDB.open('DisinfoDesk_Vault');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  const encryptAnalysis = async (analysis, cryptoKey) => {
    const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
    const compressed = await new Response(
      new Blob([JSON.stringify({ ...analysis, expiresAt })]).stream().pipeThrough(new CompressionStream('gzip')),
    ).arrayBuffer();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cryptoKey, compressed);
    return { id: analysis.id, timestamp: analysis.timestamp, expiresAt, iv: iv.buffer, cipher, isEncrypted: true };
  };
  const seedEncryptedAnalysis = async (vault, analysis) => {
    const keyDatabase = await new Promise((resolve, reject) => {
      const request = indexedDB.open('DisinfoDesk_CryptoKeys', 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    if (!keyDatabase.objectStoreNames.contains('keys')) throw new Error('Missing previous-release encryption-key store.');
    const masterKey = await new Promise((resolve, reject) => {
      const request = keyDatabase.transaction('keys').objectStore('keys').get('master_encryption_key');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    keyDatabase.close();
    if (!masterKey) throw new Error('The previous release did not persist its master encryption key.');
    const cryptoKey =
      masterKey instanceof CryptoKey
        ? masterKey
        : await crypto.subtle.importKey('jwk', masterKey, { name: 'AES-GCM' }, false, ['encrypt']);
    const record = await encryptAnalysis(analysis, cryptoKey);
    const transaction = vault.transaction('analyses', 'readwrite');
    transaction.objectStore('analyses').put(record);
    await new Promise((resolve, reject) => {
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error ?? new Error('Synthetic analysis transaction aborted.'));
    });
  };
  const seedEncryptedKeyRecord = async (keyRecord) => {
    const keyVault = await new Promise((resolve, reject) => {
      const request = indexedDB.open('DisinfoDesk_KeyVault', 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('secure_secrets')) {
          request.result.createObjectStore('secure_secrets', { keyPath: 'id' });
        }
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    const wrappingMaterial = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const wrappingJwk = await crypto.subtle.exportKey('jwk', wrappingMaterial);
    const wrappingKey = await crypto.subtle.importKey('jwk', wrappingJwk, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
    const secretIv = crypto.getRandomValues(new Uint8Array(12));
    const secretCipher = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: secretIv },
      wrappingKey,
      new TextEncoder().encode(keyRecord.value),
    );
    const transaction = keyVault.transaction('secure_secrets', 'readwrite');
    transaction.objectStore('secure_secrets').put({ id: 'gemini_wrap_key_jwk', value: JSON.stringify(wrappingJwk) });
    transaction.objectStore('secure_secrets').put({
      id: keyRecord.id,
      value: JSON.stringify({ iv: Array.from(secretIv), data: Array.from(new Uint8Array(secretCipher)) }),
    });
    await new Promise((resolve, reject) => {
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error ?? new Error('Synthetic KeyVault transaction aborted.'));
    });
    keyVault.close();
  };
  const vault = await openVault();
  if (!vault.objectStoreNames.contains('app_state') || !vault.objectStoreNames.contains('analyses')) {
    throw new Error('The previous release did not create its expected data stores.');
  }
  await seedEncryptedAnalysis(vault, fixture.analysis);
  vault.close();
  await seedEncryptedKeyRecord(fixture.keyRecord);
  return true;
};

const openSettings = () => {
  location.hash = '#/settings';
  return true;
};

const hasIntelligenceButton = () =>
  [...document.querySelectorAll('button')].some((button) => /intelligence|intelligenz/i.test(button.textContent ?? ''));

const selectIntelligence = () => {
  const button = [...document.querySelectorAll('button')].find((item) => /intelligence|intelligenz/i.test(item.textContent ?? ''));
  if (!button) return false;
  button.click();
  return true;
};

const selectOllama = () => {
  const provider = [...document.querySelectorAll('button')].find((button) => /ollama \(local\)/i.test(button.textContent ?? ''));
  if (!provider) return false;
  provider.click();
  return true;
};

const dismissReleaseNotes = () => {
  const dialog = document.querySelector('dialog[open]');
  const button = [...(dialog?.querySelectorAll('button') ?? [])].find((item) => /got it|verstanden/i.test(item.textContent ?? ''));
  if (!button) return false;
  button.click();
  return true;
};

const migratedSettings = () => {
  const provider = [...document.querySelectorAll('button')].find((button) => /ollama \(local\)/i.test(button.textContent ?? ''));
  const selectedMode = [...document.querySelectorAll('button[aria-pressed="true"]')].find((button) =>
    /selected provider|gewählter anbieter/i.test(button.textContent ?? ''),
  );
  const endpoint = document.querySelector('input[type="url"]')?.value ?? null;
  return {
    providerActive: Boolean(provider?.classList.contains('border-green-400/60')),
    endpoint,
    selectedMode: Boolean(selectedMode),
  };
};

const archiveRetainedFavorite = () =>
  [...document.querySelectorAll('button')].some((button) =>
    /favoriten entf|remove from favorites/i.test(`${button.getAttribute('aria-label') ?? ''} ${button.textContent ?? ''}`),
  );

const analysisRetained = () => document.body.textContent?.includes('Moon Landing Hoax') ?? false;

const analysisProvenanceRetained = async () => {
  const openDatabase = (name) =>
    new Promise((resolve, reject) => {
      const request = indexedDB.open(name);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  const readRecord = ({ database, store, key }) =>
    new Promise((resolve, reject) => {
      const request = database.transaction(store).objectStore(store).get(key);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  const vault = await openDatabase('DisinfoDesk_Vault');
  const keyDatabase = await openDatabase('DisinfoDesk_CryptoKeys');
  const [record, masterKey] = await Promise.all([
    readRecord({ database: vault, store: 'analyses', key: 'fc_moon_1' }),
    readRecord({ database: keyDatabase, store: 'keys', key: 'master_encryption_key' }),
  ]);
  vault.close();
  keyDatabase.close();
  const cryptoKey =
    masterKey instanceof CryptoKey
      ? masterKey
      : await crypto.subtle.importKey('jwk', masterKey, { name: 'AES-GCM' }, false, ['decrypt']);
  const compressed = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: record.iv }, cryptoKey, record.cipher);
  const analysis = await new Response(
    new Blob([compressed]).stream().pipeThrough(new globalThis.DecompressionStream('gzip')),
  ).json();
  return {
    id: analysis.id,
    title: analysis.title,
    notes: analysis.notes,
    origin: analysis.data?.origin,
  };
};

const syntheticKeyRetained = async () => {
  const records = await new Promise((resolve, reject) => {
    const request = indexedDB.open('DisinfoDesk_KeyVault');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('secure_secrets')) {
        db.close();
        resolve(null);
        return;
      }
      const store = db.transaction('secure_secrets').objectStore('secure_secrets');
      const secretRead = store.get('xai_api_key');
      const wrappingRead = store.get('gemini_wrap_key_jwk');
      const values = {};
      let completed = 0;
      const finish = () => {
        completed += 1;
        if (completed === 2) {
          db.close();
          resolve(values);
        }
      };
      secretRead.onerror = () => reject(secretRead.error);
      secretRead.onsuccess = () => { values.secret = secretRead.result; finish(); };
      wrappingRead.onerror = () => reject(wrappingRead.error);
      wrappingRead.onsuccess = () => { values.wrapping = wrappingRead.result; finish(); };
    };
  });
  if (!records?.secret || !records?.wrapping) return false;
  const storedKey = records.wrapping.value;
  const wrappingKey =
    storedKey instanceof CryptoKey
      ? storedKey
      : await crypto.subtle.importKey('jwk', JSON.parse(storedKey), { name: 'AES-GCM' }, false, ['decrypt']);
  const encrypted = JSON.parse(records.secret.value);
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(encrypted.iv) },
    wrappingKey,
    new Uint8Array(encrypted.data),
  );
  return records.secret.id === 'xai_api_key' && new TextDecoder().decode(plaintext) === 'synthetic-release-upgrade-placeholder';
};

async function selectPreviousOllamaSettings(inPage) {
  await inPage(openSettings);
  await until('previous release settings route', () => inPage(hasIntelligenceButton));
  if (!(await inPage(selectIntelligence))) throw new Error('The previous release has no Intelligence tab.');
  if (!(await inPage(selectOllama))) throw new Error('Could not select Ollama in the previous release settings.');
  await until('previous release Ollama selection applied', async () => {
    const settings = await inPage(migratedSettings);
    return settings.providerActive && settings.endpoint === 'http://localhost:11434' ? settings : false;
  });
}

async function createPreviousFavorite(inPage) {
  await inPage(visitArchive);
  await until('previous release archive', () => inPage(() => document.querySelector('#main-content h1')?.textContent));
  const previousMarker = await stableFavoriteStateMarker(inPage);
  if (!(await inPage(addFavorite))) throw new Error('Could not create the synthetic catalog favorite.');
  await stableFavoriteStateMarker(inPage, previousMarker);
}

async function preparePreviousProfile(inPage) {
  await checkFirstStart(inPage);
  await selectPreviousOllamaSettings(inPage);
  await createPreviousFavorite(inPage);
  const seeded = await inPage(seedProfile, profile);
  if (seeded !== true) throw new Error('Could not seed the synthetic previous-release profile.');
}

async function verifyPreviousSettingsAfterRestart(inPage) {
  await until('previous release app after profile reload', () => inPage(() => document.querySelector('#main-content h1')?.textContent));
  await inPage(openSettings);
  await until('reloaded previous release settings route', () => inPage(hasIntelligenceButton));
  if (!(await inPage(selectIntelligence))) throw new Error('The previous release lost its Intelligence settings tab.');
  const settings = await until('previous release Ollama setting persisted after restart', async () => {
    const settings = await inPage(migratedSettings);
    return settings.providerActive && settings.endpoint === 'http://localhost:11434' ? settings : false;
  });
  if (!settings) throw new Error('The selected Ollama provider and endpoint did not persist across the old app restart.');
}

async function verifyCandidateSettings(inPage) {
  await inPage(openSettings);
  await until('upgraded settings route', () => inPage(hasIntelligenceButton));
  if (!(await inPage(selectIntelligence))) throw new Error('The upgraded settings page has no Intelligence tab.');
  const settings = await until('v6 settings migration', async () => {
    const result = await inPage(migratedSettings);
    return result.providerActive && result.endpoint === 'http://localhost:11434' && result.selectedMode ? result : false;
  });
  if (!settings) throw new Error('The v6 provider settings or Selected Provider default were not preserved.');
}

async function verifyCandidateSettingsAfterRestart(inPage) {
  await until('upgraded app after candidate restart', () => inPage(() => document.querySelector('#main-content h1')?.textContent));
  await verifyCandidateSettings(inPage);
}

async function verifyCandidateFavorite(inPage) {
  await inPage(visitArchive);
  await until('upgraded archive route', () => inPage(() => document.querySelector('#main-content h1')?.textContent));
  if (!(await until('catalog favorite retained', () => inPage(archiveRetainedFavorite)))) {
    throw new Error('The synthetic catalog favorite was lost during the package upgrade.');
  }
}

async function verifyCandidateAnalysis(inPage) {
  await inPage(() => { location.hash = '#/analyses'; return true; });
  await until('upgraded analyses route', () => inPage(() => document.querySelector('#main-content h1')?.textContent));
  if (!(await until('legacy analysis retained', () => inPage(analysisRetained)))) {
    throw new Error('The synthetic legacy analysis was lost during the package upgrade.');
  }
  const provenance = await until('legacy analysis provenance retained', () => inPage(analysisProvenanceRetained));
  if (!isDeepStrictEqual(provenance, expectedAnalysisProvenance)) {
    throw new Error('The encrypted analysis or its legacy provenance changed during upgrade.');
  }
}

async function verifyCandidateRecords(inPage) {
  await verifyCandidateFavorite(inPage);
  await verifyCandidateAnalysis(inPage);
  if ((await inPage(syntheticKeyRetained)) !== true) throw new Error('The synthetic KeyVault record changed during upgrade.');
}

// Only renew privacy consent for a synthetic profile with an older policy.
const renewPrivacy = () => {
  const dialog = document.querySelector('[aria-labelledby="onboarding-title"]');
  const start = [...(dialog?.querySelectorAll('button') ?? [])].find((item) => /^Initiali[sz]/.test(item.textContent.trim()));
  const box = dialog?.querySelector('input[type="checkbox"]');
  if (!start || !box) return false;
  if (!box.checked) box.click();
  else if (!start.disabled) start.click();
  return true;
};

async function verifyCandidateProfile(inPage) {
  await until('upgraded app content', async () => {
    if (await inPage(renewPrivacy)) return false;
    return inPage(() => document.querySelector('#main-content h1')?.textContent);
  });
  await until('candidate release notes dialog', () => inPage(() => Boolean(document.querySelector('dialog[open]'))));
  if (!(await inPage(dismissReleaseNotes))) throw new Error('Could not dismiss the candidate release notes dialog.');
  await verifyCandidateSettings(inPage);
  await verifyCandidateRecords(inPage);
}

try {
  install(previousDeb);
  await withSession('upgrade-before', preparePreviousProfile);
  await withSession('upgrade-before-reload', verifyPreviousSettingsAfterRestart);

  install(candidateDeb);
  const installedVersion = spawnSync('dpkg-query', ['-W', '-f=${Version}', packageName], { encoding: 'utf8' }).stdout.trim();
  if (installedVersion !== candidateVersion) {
    throw new Error(`Installed package version ${installedVersion} does not match candidate ${candidateVersion}.`);
  }
  await withSession('upgrade-after', verifyCandidateProfile);
  await withSession('upgrade-after-reload', verifyCandidateSettingsAfterRestart);
  console.log(`PASS: Linux package ${previousVersion} to ${installedVersion} replaced in place with its synthetic WebKit profile intact (explicit Debian downgrade allowance).`);
} catch (error) {
  console.error(`FAIL: ${error.message}`);
  process.exitCode = 1;
} finally {
  driver.kill();
  if (packageName) spawnSync('sudo', ['apt-get', 'remove', '-y', packageName], { stdio: 'inherit' });
}
