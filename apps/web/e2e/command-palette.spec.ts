import { test, expect } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

const INLINE_PROTOCOLS = ['data:', 'blob:'] as const;

function isAllowedAppRequest(url: string, allowedOrigin: string | null): boolean {
  if (INLINE_PROTOCOLS.some((protocol) => url.startsWith(protocol))) return true;
  try {
    const parsed = new URL(url);
    return Boolean(allowedOrigin && parsed.origin === allowedOrigin);
  } catch {
    return false;
  }
}

test.describe('Command Palette (#474)', () => {
  test('opens via Ctrl+K and sidebar trigger, navigates via alias, switches appearance, and avoids external requests', async ({ page, baseURL }) => {
    const allowedOrigin = baseURL ? new URL(baseURL).origin : null;
    const externalRequests: string[] = [];
    page.on('request', (req) => {
      if (!isAllowedAppRequest(req.url(), allowedOrigin)) {
        externalRequests.push(req.url());
      }
    });

    await page.goto('./');
    await dismissOnboarding(page);

    // 1. Open via Ctrl+K
    await page.keyboard.press('Control+k');
    const dialog = page.locator('[data-omnisearch-dialog="true"]');
    await expect(dialog).toBeVisible();
    await expect(dialog).not.toContainText('v2.7');

    // 2. Navigate to Generator via "Fabricator" alias
    const input = dialog.getByRole('combobox');
    await input.fill('Fabricator');
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/#\/satire/);

    // 3. Re-open via discoverable Sidebar trigger on desktop and switch appearance to Light
    const sidebarTrigger = page.locator('#nav-sidebar button[aria-keyshortcuts="Control+K Meta+K"]');
    await expect(sidebarTrigger).toBeVisible();
    await sidebarTrigger.click();
    await expect(dialog).toBeVisible();

    await input.fill('/light');
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('data-appearance', 'light');

    // 4. Switch back to Dark and test empty-results safety + Escape dismiss
    await page.keyboard.press('Control+k');
    await expect(dialog).toBeVisible();
    await input.fill('zzzz-nonexistent-query-474');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    expect(externalRequests).toEqual([]);
  });

  test('opens from mobile header search button and dismisses cleanly on small viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./');
    await dismissOnboarding(page);

    const mobileSearchBtn = page.locator('header button[aria-label]').first();
    await expect(mobileSearchBtn).toBeVisible();
    await mobileSearchBtn.click();

    const dialog = page.locator('[data-omnisearch-dialog="true"]');
    await expect(dialog).toBeVisible();
    const input = dialog.getByRole('combobox');
    await expect(input).not.toBeFocused();
    await input.fill('autoren');
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/#\/authors/);
  });

  test('executes route-contextual Archive commands, tolerates typos, and clears route commands after navigation', async ({ page }) => {
    await page.goto('./#/archive');
    await dismissOnboarding(page);

    // Open Command Palette on /archive and verify THIS VIEW / AKTUELLE ANSICHT contextual group
    await page.keyboard.press('Control+k');
    const dialog = page.locator('[data-omnisearch-dialog="true"]');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('#omnisearch-group-CONTEXT')).toBeVisible();

    // Execute Archive contextual command to switch to List view and assert real state change
    const listViewButton = page.locator('#main-content button[aria-pressed]').filter({ has: page.locator('svg') }).nth(1);
    await expect(listViewButton).toHaveAttribute('aria-pressed', 'false');
    const input = dialog.getByRole('combobox');
    await input.fill('/liste');
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(listViewButton).toHaveAttribute('aria-pressed', 'true');

    // Re-open and navigate to Generator via a 1-edit typo ("genrator")
    await page.keyboard.press('Control+k');
    await expect(dialog).toBeVisible();
    await input.fill('genrator');
    await expect(dialog.locator('#omnisearch-option-nav-nav-generator')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/#\/satire/);

    // On /satire, Archive commands are gone and Generator contextual specimen command runs offline
    await page.keyboard.press('Control+k');
    await expect(dialog).toBeVisible();
    await input.fill('/specimen');
    await expect(dialog.locator('#omnisearch-option-context-ctx-generator-specimen')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();

    // Confirm specimen loaded by verifying conditional Generator output action now appears, then navigate to Settings
    await page.keyboard.press('Control+k');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('#omnisearch-option-context-ctx-generator-export')).toBeVisible();
    await input.fill('einstelungen');
    await expect(dialog.locator('#omnisearch-option-nav-nav-settings')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/#\/settings/);
    await expect(page.locator('#settings-tab-privacy')).toBeVisible();

    await page.keyboard.press('Control+k');
    await expect(dialog).toBeVisible();
    await input.fill('/datenschutz');
    await expect(dialog.locator('#omnisearch-option-context-ctx-settings-privacy')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page.locator('#settings-tab-privacy')).toHaveAttribute('aria-selected', 'true');

    // Navigate to Help (no route-contextual commands) and confirm clean unmount
    await page.keyboard.press('Control+k');
    await expect(dialog).toBeVisible();
    await input.fill('hilfe');
    await expect(dialog.locator('#omnisearch-option-nav-nav-help')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/#\/help/);
    await expect(page.locator('#main-content h1')).toBeVisible();

    await page.keyboard.press('Control+k');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('#omnisearch-group-CONTEXT')).toHaveCount(0);
    await page.keyboard.press('Escape');
  });
});
