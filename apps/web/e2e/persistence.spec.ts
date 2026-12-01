/** What a user does must still be there after a reload and in a new tab (#208). */
import { expect, test, type Page } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

const FAVORITE_ADD = /favoriten hinzuf|add to favorites/i;
const FAVORITE_REMOVE = /favoriten entf|remove from favorites/i;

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
    const changed = Date.now();
    await page.getByRole('button', { name: FAVORITE_ADD }).first().click();
    await expect(page.getByRole('button', { name: FAVORITE_REMOVE })).toHaveCount(1);
    await waitForStored(page, 'persist:theory_data', changed);

    await page.reload();
    await expect(page.getByRole('button', { name: FAVORITE_REMOVE })).toHaveCount(1);
    await expect(page.locator('[role="dialog"] input[type="checkbox"]')).toHaveCount(0);

    const second = await context.newPage();
    await second.goto(`${baseURL}#/archive`);
    await expect(second.getByRole('button', { name: FAVORITE_REMOVE })).toHaveCount(1);

    expect(failures).toEqual([]);
  });
});
