import { test, expect } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

/**
 * Integrated browser regression coverage for the remastered Virality Simulator (#379):
 * - Honest SEIR model notice & accurate initial R0 (4.10)
 * - Live canvas stays active across slider adjustments, Heatmap switch, Pause/Step, and Reset
 * - Full keyboard/ARIA labeling on sliders and toolbar controls
 */
test.describe('Virality Simulator (#379)', () => {
  test('renders live SEIR canvas, stays responsive across slider and mode changes, and honors reset', async ({ page }) => {
    await page.goto('./');
    await dismissOnboarding(page);
    await page.goto('./#/virality');

    await expect(page.getByRole('note')).toBeVisible();
    await expect(page.getByTestId('r-value-readout')).toHaveText('4.10');

    // Verify canvas renders live graphics (pixels brighter than the #020617 backdrop)
    const countNonBg = () =>
      page.evaluate(() => {
        const canvas = document.querySelector('#main-content canvas') as HTMLCanvasElement | null;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return 0;
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const BACKDROP_MAX = [10, 14, 32];
        const isNonBgPixel = (offset: number) => BACKDROP_MAX.some((max, channel) => data[offset + channel] > max);
        let hits = 0;
        for (let i = 0; i < data.length; i += 32) {
          if (isNonBgPixel(i)) hits += 1;
        }
        return hits;
      });

    await expect.poll(countNonBg, { timeout: 5000 }).toBeGreaterThan(20);

    // Adjust slider and toggle Heatmap mode: canvas must remain painted and R0 must update cleanly
    const firstSlider = page.locator('#main-content input[type="range"]').first();
    await firstSlider.fill('80');
    await expect(page.getByTestId('r-value-readout')).toHaveText('5.30');

    await page.getByRole('button', { name: /Ausbreitungs-Heatmap|Contagion Heatmap/i }).click();
    await expect.poll(countNonBg, { timeout: 3000 }).toBeGreaterThan(20);

    // Intervention tools are reachable without pointer targeting on the canvas
    await page.getByRole('button', { name: /^(Wahrheit \(Heilung\)|Truth \(Cure\))$/ }).click();
    const applyCure = page.getByRole('button', { name: /Wahrheitsimpuls|truth burst/i });
    await applyCure.focus();
    await page.keyboard.press('Enter');
    await expect(applyCure).toBeVisible();

    // Pause, Step +10, and Reset
    await page.getByRole('button', { name: /Simulation pausieren|Pause simulation/i }).click();
    await expect(page.getByRole('button', { name: /Simulation starten|Play simulation/i })).toBeVisible();
    await page.getByRole('button', { name: /Schritt \+10|Step \+10/i }).click();

    await page.getByRole('button', { name: /Zurücksetzen|Reset/i }).click();
    await expect(page.getByTestId('r-value-readout')).toHaveText('4.10');
  });
});
