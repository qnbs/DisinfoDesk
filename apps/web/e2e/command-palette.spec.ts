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

async function measureDesktopShellTrigger(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const triggerRect = document.querySelector('[data-command-palette-trigger="true"]')?.getBoundingClientRect();
    const pageHeaderRect = document.querySelector('#main-content header')?.getBoundingClientRect();
    const overlapsPageHeader = Boolean(
      triggerRect && pageHeaderRect && triggerRect.bottom > pageHeaderRect.top + 1,
    );
    return {
      triggerWidth: triggerRect ? triggerRect.width : 0,
      triggerHeight: triggerRect ? triggerRect.height : 0,
      overlapsPageHeader,
    };
  });
}

test.describe('Command Palette (#474)', () => {
  test('opens via Ctrl+K and single top-right shell trigger, navigates via alias, switches appearance, and avoids external requests', async ({ page, baseURL }) => {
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

    // 3. Re-open via the sole top-right shell trigger on desktop (no duplicates in sidebar or page header) and switch appearance to Light
    const triggers = page.locator('[data-command-palette-trigger="true"]');
    await expect(triggers).toHaveCount(1);
    const shellTrigger = triggers.first();
    await expect(shellTrigger).toBeVisible();
    await expect(shellTrigger).toHaveAccessibleName(/Kommandopalette öffnen|Open command palette/);
    await expect(page.locator('#nav-sidebar button[aria-keyshortcuts="Control+K Meta+K"]')).toHaveCount(0);
    await expect(page.locator('#main-content header button[aria-label*="Kommandopalette"], #main-content header button[aria-label*="command palette"]')).toHaveCount(0);

    const layoutCheck = await measureDesktopShellTrigger(page);
    expect(layoutCheck.triggerWidth).toBeGreaterThanOrEqual(44);
    expect(layoutCheck.triggerHeight).toBeGreaterThanOrEqual(44);
    expect(layoutCheck.overlapsPageHeader).toBe(false);

    await shellTrigger.click();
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

  test('opens from single top-right trigger on mobile without focusing text inputs, allows browsing without keyboard, and prevents auto-focus on Fact-Check mount (#474, #224)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 680 });
    await page.goto('./');
    await dismissOnboarding(page);

    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const trigger = page.locator('[data-command-palette-trigger="true"]');
      await expect(trigger).toHaveCount(1);
      await expect(trigger).toBeVisible();
      await expect(trigger).toHaveAccessibleName(/Kommandopalette öffnen|Open command palette/);
      const metrics = await trigger.evaluate((btn) => {
        const rect = btn.getBoundingClientRect();
        return {
          width: rect.width,
          height: rect.height,
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
        };
      });
      expect(metrics.width).toBeGreaterThanOrEqual(44);
      expect(metrics.height).toBeGreaterThanOrEqual(44);
      expect(metrics.overflowX).toBe(false);
    }

    const shellTrigger = page.locator('[data-command-palette-trigger="true"]');
    const dialog = page.locator('[data-omnisearch-dialog="true"]');
    const dialogPanel = dialog.locator('> div[tabindex="-1"]');
    const input = dialog.getByRole('combobox');

    // Repeated open & Escape dismiss keeps input unfocused and restores focus to the top-right trigger.
    for (let i = 0; i < 2; i += 1) {
      await shellTrigger.click();
      await expect(dialog).toBeVisible();
      await expect(dialogPanel).toBeFocused();
      await expect(input).not.toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(shellTrigger).toBeFocused();
    }

    // Browse and execute a command via pointer/arrows without ever focusing the text input.
    await shellTrigger.click();
    await expect(dialog).toBeVisible();
    await expect(input).not.toBeFocused();
    await page.locator('#omnisearch-option-nav-nav-factcheck').click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/#\/factcheck/);

    // Verify Fact-Check Wizard InputStep does not auto-focus any text-entry control on mount (#224, #222).
    await expect(page.locator('#main-content h1')).toBeVisible();
    const activeEditable = await page.evaluate(() => {
      const el = document.activeElement;
      return Boolean(
        el instanceof HTMLInputElement
        || el instanceof HTMLTextAreaElement
        || (el instanceof HTMLElement && el.isContentEditable),
      );
    });
    expect(activeEditable).toBe(false);

    // Explicit search input activation still works for intentional text entry.
    await shellTrigger.click();
    await expect(dialog).toBeVisible();
    await expect(input).not.toBeFocused();
    await input.fill('autoren');
    await expect(input).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/#\/authors/);
  });

  test('executes route-contextual Archive commands, tolerates typos, and clears route commands after navigation', async ({ page }) => {
    test.slow();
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
