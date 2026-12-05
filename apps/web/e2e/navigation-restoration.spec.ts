import { expect, test } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

test('Archive restores its loaded records and scroll anchor after returning from a detail', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#/archive');
  await dismissOnboarding(page);

  await page.getByRole('button', { name: /load additional records|weitere datensätze|weitere einträge/i }).click();
  const records = page.locator('#main-content a[href*="/archive/"]');
  await expect(records).toHaveCount(24);

  const target = records.nth(18);
  const focusKey = await target.getAttribute('data-navigation-focus-key');
  await target.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1600);
  const scroller = page.locator('#route-scroll-container');
  const topBefore = await target.evaluate((element) => {
    const scroller = element.closest('#main-content')?.querySelector(':scope > div.overflow-y-auto');
    return scroller ? element.getBoundingClientRect().top - scroller.getBoundingClientRect().top : null;
  });
  expect(topBefore).not.toBeNull();

  await target.click();
  await expect(page).toHaveURL(/#\/archive\/[^/?]+$/);
  await expect(page.locator('#route-scroll-container')).toHaveJSProperty('scrollTop', 0);
  await page.getByRole('button', { name: /back|zurück/i }).evaluate((element) => {
    (element as HTMLButtonElement).click();
  });
  await expect(page).toHaveURL(/#\/archive$/);
  await expect(records).toHaveCount(24);
  await page.waitForFunction(() => (document.getElementById('route-scroll-container')?.scrollTop ?? 0) > 0);

  const restoredTarget = page.locator(`[data-navigation-focus-key="${focusKey}"]`);
  const topAfter = await restoredTarget.evaluate((element) => {
    const scroller = element.closest('#main-content')?.querySelector(':scope > div.overflow-y-auto');
    return scroller ? element.getBoundingClientRect().top - scroller.getBoundingClientRect().top : null;
  });
  expect(topAfter).not.toBeNull();
  expect(Math.abs(topAfter! - topBefore!)).toBeLessThanOrEqual(16);
  await expect(restoredTarget).toBeFocused();
});

test('Authors restores its search and view mode after returning from a dossier', async ({ page }) => {
  await page.goto('/#/authors');
  await dismissOnboarding(page);

  const listView = page.getByRole('button', { name: /list view|listenansicht/i });
  await listView.click();
  const search = page.locator('#main-content input[type="text"]').first();
  const authorName = await page.locator('#main-content h3').first().innerText();
  await search.fill(authorName);
  await expect(page.locator('#main-content h3').first()).toHaveText(authorName);

  const row = page.locator('#main-content h3').first().locator('xpath=../../..');
  await row.locator('button').click();
  await expect(page).toHaveURL(/#\/authors\/[^/?]+$/);
  await page.getByRole('button', { name: /back|zurück/i }).evaluate((element) => {
    (element as HTMLButtonElement).click();
  });
  await expect(page).toHaveURL(/#\/authors$/);

  await expect(search).toHaveValue(authorName);
  await expect(listView).toHaveClass(/bg-slate-800/);
  await expect(row.locator('button')).toBeFocused();
});
