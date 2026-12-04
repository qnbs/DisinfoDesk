// Installs the released Linux package, seeds a synthetic profile, upgrades it, and checks the same profile.
// Usage: xvfb-run -a node scripts/smoke/desktop-upgrade.mjs <binary> <candidate-deb> <previous-deb>
/* global Blob, CompressionStream, CryptoKey, console, crypto, document, fetch, indexedDB, location, Response, TextDecoder, TextEncoder */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { checkFirstStart, until } from './desktop-checks.mjs';

const args = process.argv.slice(2);
if (args.length !== 3 || args.some((argument) => !argument)) {
  throw new Error('Expected binary and both package paths.');
}
const [applicationPath, candidateDebPath, previousDebPath] = args;
const application = resolve(applicationPath);
const candidateDeb = resolve(candidateDebPath);
const previousDeb = resolve(previousDebPath);
const packageField = (packagePath, field) =>
  spawnSync('dpkg-deb', ['-f', packagePath, field], { encoding: 'utf8' }).stdout.trim();
const packageName = packageField(candidateDeb, 'Package');
const previousPackageName = packageField(previousDeb, 'Package');
const candidateVersion = packageField(candidateDeb, 'Version');
const previousVersion = packageField(previousDeb, 'Version');
const expectedVersion = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;
if (!packageName || packageName !== previousPackageName) throw new Error('The RC2 and candidate package names do not match.');
if (previousVersion !== '2.1.0-rc.2') throw new Error(`Unexpected previous package version: ${previousVersion}`);
if (candidateVersion !== expectedVersion) throw new Error(`Candidate package version ${candidateVersion} does not match ${expectedVersion}.`);
const profile = JSON.parse(
  readFileSync(new URL('../../apps/web/e2e-release-upgrade/legacy-v6-profile.json', import.meta.url), 'utf8'),
);
const driver = spawn('tauri-driver', [], { stdio: 'inherit' });

async function call(method, path, body) {
  const response = await fetch(`http://127.0.0.1:4444${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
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

async function withSession(name, execute) {
  const { sessionId } = await until(
    'desktop upgrade session',
    () => call('POST', '/session', { capabilities: { alwaysMatch: { 'tauri:options': { application } } } }),
    120_000,
    110_000,
  );
  const inPage = (fn, arg = null) =>
    call('POST', `/session/${sessionId}/execute/async`, {
      script: `const [arg, done] = arguments; Promise.resolve((${fn})(arg)).then(done, (e) => done({ failed: String(e) }));`,
      args: [arg],
    });
  try {
    await execute(inPage);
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

const favoriteIsStored = () =>
  new Promise((resolve) => {
    const request = indexedDB.open('DisinfoDesk_Vault');
    request.onerror = () => resolve(false);
    request.onsuccess = () => {
      const db = request.result;
      const read = db.transaction('app_state').objectStore('app_state').get('persist:theory_data');
      read.onerror = () => resolve(false);
      read.onsuccess = () => {
        db.close();
        resolve(Boolean(read.result));
      };
    };
  });

const seedProfile = async (fixture) => {
  const openVault = () =>
    new Promise((resolve, reject) => {
      const request = indexedDB.open('DisinfoDesk_Vault');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  const vault = await openVault();
  if (!vault.objectStoreNames.contains('app_state') || !vault.objectStoreNames.contains('analyses')) {
    throw new Error('The previous release did not create its expected data stores.');
  }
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
  const compressed = await new Response(
    new Blob([JSON.stringify({ ...fixture.analysis, expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000 })])
      .stream()
      .pipeThrough(new CompressionStream('gzip')),
  ).arrayBuffer();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cryptoKey, compressed);
  const tx = vault.transaction('analyses', 'readwrite');
  tx.objectStore('analyses').put({
    id: fixture.analysis.id,
    timestamp: fixture.analysis.timestamp,
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
    iv: iv.buffer,
    cipher,
    isEncrypted: true,
  });
  await new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('Synthetic data transaction aborted.'));
  });
  vault.close();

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
  const keyTx = keyVault.transaction('secure_secrets', 'readwrite');
  const wrappingMaterial = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const wrappingJwk = await crypto.subtle.exportKey('jwk', wrappingMaterial);
  const wrappingKey = await crypto.subtle.importKey('jwk', wrappingJwk, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  const secretIv = crypto.getRandomValues(new Uint8Array(12));
  const secretCipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: secretIv },
    wrappingKey,
    new TextEncoder().encode(fixture.keyRecord.value),
  );
  keyTx.objectStore('secure_secrets').put({ id: 'gemini_wrap_key_jwk', value: JSON.stringify(wrappingJwk) });
  keyTx.objectStore('secure_secrets').put({
    id: fixture.keyRecord.id,
    value: JSON.stringify({ iv: Array.from(secretIv), data: Array.from(new Uint8Array(secretCipher)) }),
  });
  await new Promise((resolve, reject) => {
    keyTx.oncomplete = resolve;
    keyTx.onerror = () => reject(keyTx.error);
    keyTx.onabort = () => reject(keyTx.error ?? new Error('Synthetic KeyVault transaction aborted.'));
  });
  keyVault.close();
  return true;
};

const openSettings = () => {
  location.hash = '#/settings';
  return true;
};

const selectIntelligence = () => {
  const tab = [...document.querySelectorAll('[role="tab"]')].find((item) => /intelligence|intelligenz/i.test(item.textContent ?? ''));
  if (!tab) return false;
  tab.click();
  return true;
};

const selectOllama = () => {
  const provider = [...document.querySelectorAll('button')].find((button) => /ollama \(local\)/i.test(button.textContent ?? ''));
  if (!provider) return false;
  provider.click();
  return true;
};

const rootSettingsAreStored = () =>
  new Promise((resolve) => {
    const request = indexedDB.open('DisinfoDesk_Vault');
    request.onerror = () => resolve(false);
    request.onsuccess = () => {
      const db = request.result;
      const read = db.transaction('app_state').objectStore('app_state').get('persist:root_settings');
      read.onerror = () => resolve(false);
      read.onsuccess = () => {
        db.close();
        resolve(Boolean(read.result));
      };
    };
  });

const migratedSettings = () => {
  const provider = [...document.querySelectorAll('button')].find((button) => /ollama \(local\)/i.test(button.textContent ?? ''));
  const selectedMode = [...document.querySelectorAll('button[aria-pressed="true"]')].find((button) =>
    /selected provider|gewählter anbieter/i.test(button.textContent ?? ''),
  );
  const endpoint = document.querySelector('input[type="url"]')?.value ?? null;
  return {
    providerActive: Boolean(provider && (provider.getAttribute('aria-pressed') === 'true' || endpoint)),
    endpoint,
    selectedMode: Boolean(selectedMode),
  };
};

const archiveRetainedFavorite = () =>
  [...document.querySelectorAll('button')].some((button) =>
    /favoriten entf|remove from favorites/i.test(`${button.getAttribute('aria-label') ?? ''} ${button.textContent ?? ''}`),
  );

const analysisRetained = () => document.body.textContent?.includes('Moon Landing Hoax') ?? false;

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

try {
  if (![application, candidateDeb, previousDeb].every(Boolean)) throw new Error('Expected binary and both package paths.');
  install(previousDeb);
  await withSession('upgrade-before', async (inPage) => {
    await checkFirstStart(inPage);
    await inPage(openSettings);
    await until('previous release settings route', () => inPage(() => document.querySelector('[role="tab"]')));
    if (!(await inPage(selectIntelligence))) throw new Error('The previous release has no Intelligence tab.');
    if (!(await inPage(selectOllama))) throw new Error('Could not select Ollama in the previous release settings.');
    await until('previous release provider settings stored', () => inPage(rootSettingsAreStored));
    const oldSettings = await inPage(migratedSettings);
    if (oldSettings.endpoint !== 'http://localhost:11434') {
      throw new Error(`The previous release did not persist the selected Ollama endpoint: ${oldSettings.endpoint}`);
    }
    await inPage(visitArchive);
    await until('previous release archive', () => inPage(() => document.querySelector('#main-content h1')?.textContent));
    if (!(await inPage(addFavorite))) throw new Error('Could not create the synthetic catalog favorite.');
    await until('synthetic favorite stored', () => inPage(favoriteIsStored));
    const seeded = await inPage(seedProfile, profile);
    if (seeded !== true) throw new Error('Could not seed the synthetic previous-release profile.');
  });

  await withSession('upgrade-before-reload', async (inPage) => {
    await until('previous release app after profile reload', () => inPage(() => document.querySelector('#main-content h1')?.textContent));
    await inPage(openSettings);
    await until('reloaded previous release settings route', () => inPage(() => document.querySelector('[role="tab"]')));
    if (!(await inPage(selectIntelligence))) throw new Error('The previous release lost its Intelligence settings tab.');
    const endpoint = await until('previous release Ollama setting persisted after restart', async () => {
      const settings = await inPage(migratedSettings);
      return settings.endpoint === 'http://localhost:11434' ? settings.endpoint : false;
    });
    if (!endpoint) throw new Error('The selected Ollama endpoint did not persist across the old app restart.');
  });

  install(candidateDeb);
  const installedVersion = spawnSync('dpkg-query', ['-W', '-f=${Version}', packageName], { encoding: 'utf8' }).stdout.trim();
  if (installedVersion !== candidateVersion) {
    throw new Error(`Installed package version ${installedVersion} does not match candidate ${candidateVersion}.`);
  }
  await withSession('upgrade-after', async (inPage) => {
    await until('upgraded app content', () => inPage(() => document.querySelector('#main-content h1')?.textContent));
    await inPage(openSettings);
    await until('upgraded settings route', () => inPage(() => document.querySelector('[role="tab"]')));
    if (!(await inPage(selectIntelligence))) throw new Error('The upgraded settings page has no Intelligence tab.');
    const settings = await until('v6 settings migration', async () => {
      const result = await inPage(migratedSettings);
      return result.providerActive && result.endpoint === 'http://localhost:11434' && result.selectedMode ? result : false;
    });
    if (!settings) throw new Error('The v6 provider settings or Selected Provider default were not preserved.');

    await inPage(visitArchive);
    await until('upgraded archive route', () => inPage(() => document.querySelector('#main-content h1')?.textContent));
    if (!(await until('catalog favorite retained', () => inPage(archiveRetainedFavorite)))) {
      throw new Error('The synthetic catalog favorite was lost during the package upgrade.');
    }

    await inPage(() => { location.hash = '#/analyses'; return true; });
    await until('upgraded analyses route', () => inPage(() => document.querySelector('#main-content h1')?.textContent));
    if (!(await until('legacy analysis retained', () => inPage(analysisRetained)))) {
      throw new Error('The synthetic legacy analysis was lost during the package upgrade.');
    }
    if (!(await inPage(syntheticKeyRetained))) throw new Error('The synthetic KeyVault record changed during upgrade.');
  });
  console.log(`PASS: Linux package ${previousVersion} to ${installedVersion} replaced in place with its synthetic WebKit profile intact (explicit Debian downgrade allowance).`);
} catch (error) {
  console.error(`FAIL: ${error.message}`);
  process.exitCode = 1;
} finally {
  driver.kill();
  if (packageName) spawnSync('sudo', ['apt-get', 'remove', '-y', packageName], { stdio: 'inherit' });
}
