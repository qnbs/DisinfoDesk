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
  await target.locator('xpath=..').evaluate(async (card) => {
    await Promise.all(card.getAnimations().map((animation) => animation.finished));
  });
  const topBefore = await target.evaluate((element) => {
    const scroller = element.closest('#main-content')?.querySelector(':scope > div.overflow-y-auto');
    return scroller ? element.getBoundingClientRect().top - scroller.getBoundingClientRect().top : null;
  });
  expect(topBefore).not.toBeNull();

  await target.click();
  await expect(page).toHaveURL(/#\/archive\/[^/?]+$/);
  await expect(page.locator('#route-scroll-container')).toHaveJSProperty('scrollTop', 0);
  await page.goBack();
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

  const sortSelect = page.locator('#main-content select').first();
  await sortSelect.selectOption('TITLE_ASC');
  await expect(sortSelect).toHaveValue('TITLE_ASC');
});

test('Archive list rows support keyboard navigation and related-detail return', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/archive');
  await dismissOnboarding(page);
  await page.getByRole('button', { name: /view mode: list view|ansichtsmodus: liste|listenansicht/i }).click();
  const keyboardRow = page.locator('#main-content [data-navigation-focus-key^="theory:"]').first();
  const keyboardFocusKey = await keyboardRow.getAttribute('data-navigation-focus-key');
  if (!keyboardFocusKey) throw new Error('Expected an Archive list row to expose its focus key');
  const keyboardTheoryId = keyboardFocusKey.slice('theory:'.length);
  await expect(keyboardRow).toBeVisible();
  await keyboardRow.focus();
  await keyboardRow.press('Space');
  await expect(page).toHaveURL(new RegExp(`#\\/archive\\/${keyboardTheoryId}$`));

  const relatedLink = page.locator('#main-content section[aria-labelledby="related"] a').first();
  await expect(relatedLink).toBeVisible();
  const previousDetail = new URL(page.url()).hash;
  await relatedLink.click({ force: true, timeout: 5000 });
  await expect(page).toHaveURL(/#\/archive\/[^/?]+$/);
  expect(new URL(page.url()).hash).not.toBe(previousDetail);
  await page.getByRole('button', { name: /back|zurück/i }).click({ force: true, timeout: 5000 });
  await expect(page).toHaveURL(/#\/archive$/);
  await expect(keyboardRow).toBeFocused();
});

test('Authors restores its search and view mode after returning from a dossier', async ({ page }) => {
  await page.goto('/#/authors');
  await dismissOnboarding(page);

  const listView = page.getByRole('button', { name: /list view|ansichtsmodus: liste|listenansicht/i });
  await listView.click();
  const search = page.locator('#main-content input[type="text"]').first();
  const headings = page.locator('#main-content [data-navigation-anchor] h3');
  const authorDossiers = page.locator('#main-content button[data-navigation-focus-key^="author:"]');
  const originalHeadingCount = await headings.count();
  const authorName = await headings.first().innerText();
  await search.fill(authorName);
  await expect(headings).toHaveCount(1);
  await expect(headings.first()).toHaveText(authorName);
  await expect(authorDossiers).toHaveCount(1);
  expect(originalHeadingCount).toBeGreaterThan(1);

  const row = headings.first().locator('xpath=../../..');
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

test('Authors resets the loaded range when a dossier opens during search debounce', async ({ page }) => {
  await page.goto('/#/authors');
  await dismissOnboarding(page);
  await page.getByRole('button', { name: /list view|ansichtsmodus: liste|listenansicht/i }).click();

  const search = page.locator('#main-content input[type="text"]').first();
  const headings = page.locator('#main-content [data-navigation-anchor] h3');
  const loadMore = page.getByRole('button', { name: /load more profiles|mehr profile laden/i });

  await loadMore.click();
  await expect(headings).toHaveCount(24);
  await search.fill('e');
  const targetHeading = headings.filter({ hasText: /e/i }).first();
  await expect(targetHeading).toBeVisible();
  await targetHeading.locator('xpath=../../..').locator('button').click();
  await expect(page).toHaveURL(/#\/authors\/[^/?]+$/);
  await page.getByRole('button', { name: /back|zurück/i }).evaluate((element) => {
    (element as HTMLButtonElement).click();
  });
  await expect(page).toHaveURL(/#\/authors$/);
  await expect(search).toHaveValue('e');
  await expect(loadMore).toBeVisible();
});

test('Archive restores saved view state when Back reaches another Archive history entry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/archive');
  await dismissOnboarding(page);

  const listView = page.getByRole('button', { name: /view mode: list view|ansichtsmodus: liste|listenansicht/i });
  const gridView = page.getByRole('button', { name: /view mode: grid view|ansichtsmodus: raster|rasteransicht/i });
  await listView.click();
  await page.getByRole('button', { name: /load additional records|weitere datensätze|weitere einträge/i }).click();
  const records = page.locator('#main-content [data-navigation-focus-key^="theory:"]');
  await expect(records).toHaveCount(24);

  await page.evaluate(() => {
    const state = window.history.state as { idx?: number; key?: string } | null;
    const nextState = {
      ...(state ?? {}),
      key: 'alternate-archive-entry',
      idx: (typeof state?.idx === 'number' ? state.idx : 0) + 1,
    };
    window.history.pushState(nextState, '', `${window.location.pathname}#/archive?entry=alternate`);
    window.dispatchEvent(new PopStateEvent('popstate', { state: nextState }));
  });
  await expect(page).toHaveURL(/#\/archive\?entry=alternate$/);
  await expect(gridView).toHaveClass(/bg-slate-800/);
  await page.goBack();

  await expect(page).toHaveURL(/#\/archive$/);
  await expect(listView).toHaveClass(/bg-slate-800/);
  await expect(records).toHaveCount(24);
});
