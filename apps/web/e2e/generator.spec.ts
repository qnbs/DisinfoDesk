import { test, expect, type Locator, type Page } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

async function expectVaultDraftThroughResize(page: Page, recordTrigger: Locator) {
  await recordTrigger.click();
  await page.getByRole('button', { name: /Datensatz bearbeiten|Edit record/i }).click();
  const editor = page.getByRole('textbox', { name: /JSON/i });
  const draft = await editor.inputValue();
  await editor.fill('{');
  await page.getByRole('button', { name: /Änderungen speichern|Save changes/i }).click();
  const notice = page.getByRole('dialog', { name: /NACHTFREQUENZ 108,4|LATE-NIGHT SIGNAL 108\.4/i }).getByRole('status');
  await expect(notice).toContainText(/Ungültiges JSON|Invalid JSON/i);
  await expect(editor).toHaveValue('{');
  await editor.fill(`${draft}\n`);

  await page.setViewportSize({ width: 1280, height: 844 });
  await expect(page.getByTestId('vault-card')).toHaveAttribute('data-vault-overlay', 'false');
  const inspector = page.getByTestId('vault-inspector');
  await expect(inspector).not.toHaveAttribute('role', 'dialog');
  await expect(inspector).toHaveCSS('position', 'static');
  expect(await inspector.evaluate((element) => Boolean(element.closest('[data-testid="vault-card"]')))).toBe(true);
  await expect(editor).toBeFocused();
  await expect(editor).toHaveValue(`${draft}\n`);
}

/**
 * Integrated browser regression coverage for Generator Studio (#372, #373, #374):
 * - All 4 fictional artifact genres (LEAK, FORUM, ARTICLE, BROADCAST)
 * - Offline curated specimens + deterministic RhetoricBreakdown disclosure
 * - Provider-level AbortSignal cancellation of in-flight HTTP requests
 */
test.describe('Generator Studio (#372, #373, #374)', () => {
  test('renders all four fictional genres offline with Printer Bay preview and rhetorical breakdown', async ({ page }) => {
    await page.goto('./');
    await dismissOnboarding(page);
    await page.goto('./#/satire');

    // Printer Bay previews the 4th genre (Pirate Radio / Piratensender) live before fabrication
    const broadcastBtn = page.getByRole('button', { name: /Piratensender|Pirate Radio/i });
    await broadcastBtn.click();
    await expect(page.getByText('108.4 MHz')).toBeVisible();

    const specimenBtn = page.getByRole('button', { name: /Kuratiertes Muster laden|Load curated specimen/i });
    const formats: Array<[RegExp, RegExp]> = [
      [/Geleaktes Memo|Leaked Memo/i, /TOP SECRET|STRENG GEHEIM/],
      [/Foren-Rant|Forum Rant/i, /TruthSeeker_99/],
      [/Zeitungsartikel|News Article/i, /THE DAILY TRUTH/],
      [/Piratensender|Pirate Radio/i, /SUB-HARMONI[CE]/i],
    ];

    for (const [formatPattern, markerPattern] of formats) {
      await page.getByRole('button', { name: formatPattern }).click();
      await specimenBtn.click();
      await expect(page.getByText(markerPattern).first()).toBeVisible();
      await expect(page.getByRole('button', { name: /Analyse der rhetorischen Mechanik|Rhetorical Mechanics Breakdown/i })).toBeVisible();
    }

    // Breakdown toggles cleanly via click
    const toggle = page.getByRole('button', { name: /Analyse der rhetorischen Mechanik|Rhetorical Mechanics Breakdown/i });
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    // Save specimen to Vault and verify persistent fictional label in Vault DeepInspector
    await page.getByRole('button', { name: /^(Speichern|Save)$/ }).click();
    await expect(page.getByText(/Im Tresor gespeichert|Saved to the Vault/i)).toBeVisible();
    await page.goto('./#/database');
    await page.getByRole('tab', { name: /Satire/i }).first().click();
    const recordTrigger = page.getByRole('button', { includeHidden: true }).filter({ hasText: /NACHTFREQUENZ 108,4|LATE-NIGHT SIGNAL 108\.4/i }).first();
    const overlayViewports = [
      { width: 390, height: 844 },
      { width: 900, height: 844 },
    ];

    for (const viewport of overlayViewports) {
      await page.setViewportSize(viewport);
      await expect(page.getByTestId('vault-card')).toHaveAttribute('data-vault-overlay', 'true');
      await recordTrigger.click();
      const inspector = page.getByTestId('vault-inspector');
      const closeInspector = page.getByRole('button', { name: /Inspektor schließen|Close inspector/i });
      await expect(page.getByRole('dialog', { name: /NACHTFREQUENZ 108,4|LATE-NIGHT SIGNAL 108\.4/i })).toBeVisible();
      await expect(inspector).toHaveAttribute('aria-modal', 'true');
      await expect(closeInspector).toBeFocused();
      await expect(page.getByText(/FIKTIVE SATIRE|FICTIONAL SATIRE/i).first()).toBeVisible();

      await expect.poll(() => inspector.boundingBox()).toMatchObject({
        x: 0, y: 0, width: viewport.width, height: viewport.height,
      });
      expect(await inspector.evaluate((element) => element.parentElement === document.body)).toBe(true);

      await page.keyboard.press('Control+k');
      await expect(page.locator('[role="dialog"]')).toHaveCount(0);
      await expect(closeInspector).toBeFocused();
      await recordTrigger.evaluate((button) => button.focus());
      await expect(closeInspector).toBeFocused();
      await page.keyboard.press('Tab');
      expect(await inspector.evaluate((element) => element.contains(document.activeElement))).toBe(true);
      await page.keyboard.press('Escape');
      await expect(recordTrigger).toBeFocused();
    }

    await expectVaultDraftThroughResize(page, recordTrigger);
  });

  test('aborts an in-flight Ollama HTTP request via AbortSignal when cancelled', async ({ page }) => {
    await page.goto('./');
    await dismissOnboarding(page);

    // Switch provider to Ollama (Local) so no API key is needed
    await page.goto('./#/settings');
    await page.locator('button').filter({ hasText: /KI|AI|Intelligen/i }).first().click();
    await page.locator('button').filter({ hasText: /Ollama/i }).first().click();

    await page.goto('./#/satire');

    let abortedCount = 0;
    page.on('requestfailed', (req) => {
      if (req.url().includes('/v1/chat/completions') && req.failure()?.errorText?.includes('ERR_ABORTED')) {
        abortedCount += 1;
      }
    });

    await page.route('**/v1/chat/completions', async () => {
      await new Promise(() => {
        // Hold request open until browser aborts via AbortSignal
      });
    });

    await page.getByRole('button', { name: /FABRIKATION STARTEN|INITIATE FABRICATION/i }).click();
    await expect(page.getByText(/Ollama/i)).toBeVisible();

    await page.getByRole('button', { name: /Abbrechen|Cancel/i }).click();
    await expect.poll(() => abortedCount, { timeout: 5000 }).toBeGreaterThanOrEqual(1);
    await expect(page.getByRole('button', { name: /FABRIKATION STARTEN|INITIATE FABRICATION/i })).toBeEnabled();
  });
});
