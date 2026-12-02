import type { Page } from '@playwright/test';

/**
 * Dismiss the onboarding tour by clicking through all steps.
 * The app shows a boot sequence + tour on first visit (no persisted state).
 * Steps 0 (language), 1 (age-gate), 2 (privacy) are mandatory.
 * Steps 1-2 require checking a checkbox before the Next button is enabled.
 */
export async function dismissOnboarding(page: Page): Promise<void> {
  const bootOverlay = page.locator('.cursor-wait');
  await bootOverlay.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});

  const dialog = page.locator('[role="dialog"]');
  await dialog.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});

  if (!(await dialog.isVisible())) return;

  for (let i = 0; i < 10; i++) {
    if (!(await dialog.isVisible())) break;

    const checkbox = dialog.locator('input[type="checkbox"]').first();
    if (await checkbox.isVisible().catch(() => false)) {
      if (!(await checkbox.isChecked())) {
        await checkbox.check();
        await page.waitForTimeout(200);
      }
    }

    const actionBtn = dialog
      .locator('button')
      .filter({ hasText: /weiter|next|continue|start|los|begin|überspringen|skip|init/i })
      .first();
    if (await actionBtn.isVisible().catch(() => false)) {
      await actionBtn.waitFor({ state: 'visible', timeout: 2000 }).catch(() => {});
      const isDisabled = await actionBtn.isDisabled().catch(() => false);
      if (!isDisabled) {
        await actionBtn.click();
        await page.waitForTimeout(600);
      }
    } else {
      const anyBtn = dialog.locator('button').first();
      if (await anyBtn.isVisible().catch(() => false)) {
        await anyBtn.click();
        await page.waitForTimeout(600);
      } else {
        break;
      }
    }
  }

  await page.waitForTimeout(500);

  const whatsNewDialog = page.locator('dialog[open]');
  await whatsNewDialog.waitFor({ state: 'visible', timeout: 3000 }).catch(() => {});
  if (await whatsNewDialog.isVisible()) {
    const gotItBtn = whatsNewDialog
      .locator('button')
      .filter({ hasText: /verstanden|got it/i })
      .first();
    if (await gotItBtn.isVisible().catch(() => false)) {
      await gotItBtn.click();
      await page.waitForTimeout(500);
    } else {
      const closeBtn = whatsNewDialog.locator('button').first();
      if (await closeBtn.isVisible().catch(() => false)) {
        await closeBtn.click();
        await page.waitForTimeout(500);
      }
    }
  }
}
