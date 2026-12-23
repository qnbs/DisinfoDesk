/** What a user does must still be there after a reload and in a new tab (#208). */
import { expect, test, type Page } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

const FAVORITE_ADD = /favoriten hinzuf|add to favorites/i;
const FAVORITE_REMOVE = /favoriten entf|remove from favorites/i;

/** Number of records in a store, through a connection of its own. */
const countRecords = (page: Page, database: string, store: string) =>
  page.evaluate(
    ([name, storeName]) =>
      new Promise<number>(async (resolve, reject) => {
        // Opening a database that does not exist would create it, without its store.
        if (!(await indexedDB.databases()).some((database) => database.name === name)) return resolve(0);
        const open = indexedDB.open(name);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          if (!open.result.objectStoreNames.contains(storeName)) {
            open.result.close();
            resolve(0);
            return;
          }
          const count = open.result.transaction(storeName).objectStore(storeName).count();
          count.onsuccess = () => {
            open.result.close();
            resolve(count.result);
          };
        };
      }),
    [database, store] as const,
  );

/** Uses the button in the open settings page; returns the questions the app asked. */
async function deleteEverything(page: Page): Promise<string[]> {
  await page.getByRole('tab', { name: /Privatsphäre|Datenschutz|Privacy/i }).first().click();
  const questions: string[] = [];
  page.on('dialog', (dialog) => {
    questions.push(dialog.message());
    void dialog.accept();
  });
  await page.getByRole('button', { name: /SYSTEM-PURGE|SYSTEM PURGE/ }).focus();
  await page.keyboard.down('Enter');
  await expect.poll(() => questions.length, { timeout: 15_000 }).toBe(1);
  await expect(page.locator('[role="dialog"]').first()).toBeVisible({ timeout: 30_000 });
  return questions;
}

const factCheckFields = (page: Page) => ({
  search: page.getByLabel(/^(Theorien im Archiv durchsuchen|Search theories in archive)$/),
  notes: page.getByLabel(/^(Eigene Recherche-Notizen|Researcher Notes)/),
  ownClaim: page.getByText(/^(Eigene Behauptung|Your own claim)$/),
  claim: page.getByRole('textbox', { name: /Was möchtest du prüfen|What do you want to check/ }),
});

const storedTexts = (page: Page) => page.evaluate(() => Object.values(sessionStorage).join('|'));

async function writeFactCheckTexts(page: Page, baseURL: string) {
  const { search, notes, ownClaim, claim } = factCheckFields(page);
  await page.goto(`${baseURL}#/factcheck`);
  await search.fill('synthetic search');
  await notes.fill('synthetic note');
  await ownClaim.click();
  await claim.fill('synthetic claim');
  for (const text of ['synthetic search', 'synthetic note', 'synthetic claim']) {
    await expect.poll(() => storedTexts(page)).toContain(text);
  }
}

async function expectEmptyFactCheck(page: Page, baseURL: string) {
  const { search, notes, ownClaim, claim } = factCheckFields(page);
  await page.goto(`${baseURL}#/factcheck`);
  await expect(search).toHaveValue('');
  await expect(notes).toHaveValue('');
  await ownClaim.click();
  await expect(claim).toHaveValue('');
  expect(await storedTexts(page)).not.toContain('synthetic');
}

/** Returns a change-detection marker (timestamp + payload length) for an app_state record. */
async function readStoredMarker(page: Page, key: string): Promise<string | null> {
  return page.evaluate(
    (recordKey) =>
      new Promise<string | null>((resolve) => {
        const open = indexedDB.open('DisinfoDesk_Vault');
        open.onerror = () => resolve(null);
        open.onsuccess = () => {
          if (!open.result.objectStoreNames.contains('app_state')) {
            open.result.close();
            resolve(null);
            return;
          }
          const read = open.result.transaction(['app_state']).objectStore('app_state').get(recordKey);
          read.onerror = () => {
            open.result.close();
            resolve(null);
          };
          read.onsuccess = () => {
            open.result.close();
            const record = read.result as { timestamp?: number; value?: unknown } | undefined;
            if (!record) {
              resolve(null);
              return;
            }
            const serialized = typeof record.value === 'string' ? record.value : JSON.stringify(record.value ?? '');
            resolve(`${record.timestamp ?? 0}:${serialized.length}`);
          };
        };
      }),
    key,
  );
}

/** Waits until redux-persist writes stop changing (and optionally differ from a pre-action marker). */
async function waitForStableStored(
  page: Page,
  key: string,
  previous: string | null,
  requireChange: boolean,
): Promise<string | null> {
  let last: string | null = null;
  let stableReads = 0;
  await expect
    .poll(
      async () => {
        const current = await readStoredMarker(page, key);
        if (current !== last) {
          last = current;
          stableReads = 0;
          return false;
        }
        stableReads += 1;
        if (stableReads < 3) return false;
        if (!requireChange) return true;
        return current !== null && current !== previous;
      },
      { timeout: 15_000, intervals: [200] },
    )
    .toBe(true);
  return last;
}

/** Waits until redux-persist has written the record after the given time. */
async function waitForStored(page: Page, key: string, since: number): Promise<void> {
  await page.waitForFunction(
    ([recordKey, time]) =>
      new Promise<boolean>((resolve) => {
        const open = indexedDB.open('DisinfoDesk_Vault');
        open.onerror = () => resolve(false);
        open.onsuccess = () => {
          const read = open.result.transaction(['app_state']).objectStore('app_state').get(recordKey);
          read.onerror = () => resolve(false);
          read.onsuccess = () => {
            open.result.close();
            resolve((read.result?.timestamp ?? 0) >= time);
          };
        };
      }),
    [key, since] as const,
    { polling: 250, timeout: 15_000 },
  );
}

test.describe('persistence', () => {
  test('consent and a favorite survive a reload and a new tab', async ({ page, context, baseURL }) => {
    const failures: string[] = [];
    page.on('console', (message) => {
      if (/Transaction failed|DataError|Decryption failed/.test(message.text())) failures.push(message.text());
    });

    await page.goto(baseURL!);
    const started = Date.now();
    await dismissOnboarding(page);
    await waitForStored(page, 'persist:root_settings', started);

    await page.goto(`${baseURL}#/archive`);
    const addFavorite = page.getByRole('button', { name: FAVORITE_ADD }).first();
    await expect(addFavorite).toBeVisible();
    const previousMarker = await waitForStableStored(page, 'persist:theory_data', null, false);
    await addFavorite.click();
    await expect(page.getByRole('button', { name: FAVORITE_REMOVE })).toHaveCount(1);
    await waitForStableStored(page, 'persist:theory_data', previousMarker, true);

    await page.reload();
    await expect(page.getByRole('button', { name: FAVORITE_REMOVE })).toHaveCount(1);
    await expect(page.locator('[role="dialog"] input[type="checkbox"]')).toHaveCount(0);

    const second = await context.newPage();
    await second.goto(`${baseURL}#/archive`);
    await expect(second.getByRole('button', { name: FAVORITE_REMOVE })).toHaveCount(1);

    expect(failures).toEqual([]);
  });

  test('deleting everything leaves nothing of the app and everything of other projects', async ({ page, baseURL }) => {
    await page.goto(baseURL!);
    const started = Date.now();
    await dismissOnboarding(page);
    await waitForStored(page, 'persist:root_settings', started);
    await page.evaluate(async () => {
      localStorage.setItem('other-project', 'keep');
      localStorage.setItem('disinfodesk:cost-lifetime', '{"totalCostUSD":1}');
      await (await caches.open('other-project-cache')).put('/other-project/x', new Response('keep'));
      await (await caches.open('disinfodesk-images')).put(`${location.pathname}x.png`, new Response('x'));
      await new Promise<void>((resolve) => {
        const open = indexedDB.open('DisinfoDesk_KeyVault');
        // The app creates it with the first key, not at the start.
        open.onupgradeneeded = () => void open.result.createObjectStore('secure_secrets', { keyPath: 'id' });
        open.onsuccess = () => {
          const tx = open.result.transaction('secure_secrets', 'readwrite');
          tx.objectStore('secure_secrets').put({ id: 'xai_api_key', value: 'synthetic' });
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
        };
      });
    });
    expect(await countRecords(page, 'DisinfoDesk_KeyVault', 'secure_secrets')).toBe(1);

    await page.goto(`${baseURL}#/settings`);
    await page.locator('input[name="appearancePreference"][value="light"]').check();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('disinfodesk:appearance-preference'))).toBe('light');
    const questions = await deleteEverything(page);
    expect(questions[0]).toMatch(/API-Schlüssel|API keys/);

    const left = await page.evaluate(async () => ({
      foreignItem: localStorage.getItem('other-project'),
      ownItems: Object.keys(localStorage).filter((name) => name.startsWith('disinfodesk')),
      foreignCache: await caches.has('other-project-cache'),
      ownCache: await caches.has('disinfodesk-images'),
    }));
    expect(left).toEqual({ foreignItem: 'keep', ownItems: [], foreignCache: true, ownCache: false });
    expect(await countRecords(page, 'DisinfoDesk_KeyVault', 'secure_secrets')).toBe(0);
    expect(await countRecords(page, 'DisinfoDesk_Vault', 'analyses')).toBe(0);
    expect(questions).toHaveLength(1);
  });

  test('deleting everything also removes the texts of the fact check in every open tab', async ({ page, context, baseURL }) => {
    test.slow(); // several starts of the app
    await page.goto(baseURL!);
    await dismissOnboarding(page);
    const other = await context.newPage();
    for (const tab of [page, other]) await writeFactCheckTexts(tab, baseURL!);

    await page.goto(`${baseURL}#/settings`);
    await deleteEverything(page);
    // The other tab starts again by itself.
    await expect(other.locator('[role="dialog"]').first()).toBeVisible({ timeout: 30_000 });
    for (const tab of [page, other]) expect(await storedTexts(tab)).not.toContain('synthetic');

    // The same tabs, as the next person at this device finds them.
    const restarted = Date.now();
    await dismissOnboarding(page);
    await waitForStored(page, 'persist:root_settings', restarted);
    await other.reload();
    for (const tab of [page, other]) await expectEmptyFactCheck(tab, baseURL!);
  });
});
