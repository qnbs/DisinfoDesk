import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { chooseAppearance } from './chooseAppearance';
import { dismissOnboarding } from './onboarding';

/** Three saved analyses, written directly because creating them would need an AI. */
const saveThree = (page: Page) => page.evaluate(() => new Promise<void>((resolve, reject) => {
  const open = indexedDB.open('DisinfoDesk_Vault');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const transaction = open.result.transaction('analyses', 'readwrite');
    for (const id of ['t2', 't4', 't5']) {
      transaction.objectStore('analyses').put({ id, title: `Analysis ${id}`, timestamp: Date.now(), language: 'en', data: { fullDescription: 'Text' } });
    }
    transaction.onerror = () => reject(transaction.error);
    transaction.oncomplete = () => { open.result.close(); resolve(); };
  };
}));

for (const { colorScheme, width } of [{ colorScheme: 'dark', width: 1280 }, { colorScheme: 'light', width: 390 }] as const) {
  test(`reminds of a copy until one is saved (${colorScheme}, ${width} px)`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('./#/');
    await dismissOnboarding(page);
    await chooseAppearance(page, colorScheme);
    await page.goto('./#/');
    const panel = page.getByRole('region', { name: /Zuletzt gespeichert|Saved recently/ });
    const save = panel.getByRole('button', { name: /Kopie speichern|Save a copy/ });
    await expect(panel).toBeVisible();
    await expect(save).toHaveCount(0);

    await saveThree(page);
    await page.reload();
    await expect(save).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-appearance', colorScheme);
    await expect(panel).toContainText(/3 Einträge|3 items/);
    await testInfo.attach('reminder', { body: await panel.screenshot(), contentType: 'image/png' });
    const audit = await new AxeBuilder({ page }).include('section:has(time)').analyze();
    expect(audit.violations.map(({ id }) => id)).toEqual([]);

    const download = page.waitForEvent('download');
    await save.click();
    expect((await download).suggestedFilename()).toMatch(/^disinfodesk_vault_export_.*\.json$/);
    await expect(panel.getByRole('status')).toBeFocused();

    await page.reload();
    await expect(panel).toContainText('Analysis t2');
    await expect(save).toHaveCount(0);
  });
}
