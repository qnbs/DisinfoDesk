import { test, expect } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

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

    const specimenBtn = page.getByRole('button', { name: /Fiktives Muster laden|Load fictional specimen/i });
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
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./#/database');
    await page.getByRole('tab', { name: /Satire/i }).first().click();
    const recordTrigger = page.getByRole('button').filter({ hasText: /NACHTFREQUENZ|MIDNIGHT FREQUENCY/i }).first();
    await recordTrigger.click();
    const closeInspector = page.getByRole('button', { name: /Inspektor schließen|Close inspector/i });
    await expect(closeInspector).toBeFocused();
    await expect(page.getByText(/FIKTIVE SATIRE|FICTIONAL SATIRE/i).first()).toBeVisible();
    await closeInspector.click();
    await expect(recordTrigger).toBeFocused();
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
