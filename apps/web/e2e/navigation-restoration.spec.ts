import { expect, test, type Page } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

/** Stops the clock of the page. Its own time counts: it runs ahead of the test after `runFor`. */
async function pauseClock(page: Page) {
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 10_000);
}

test('Archive restores its loaded records and scroll anchor after returning from a detail', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.clock.install();
  await page.goto('/#/archive');
  await dismissOnboarding(page);
  await page.clock.runFor(301);

  await page.getByRole('button', { name: /load additional records|weitere datensätze|weitere einträge/i }).click();
  const records = page.locator('#main-content a[href*="/archive/"]');
  await expect(records).toHaveCount(24);

  const target = records.nth(18);
  const focusKey = await target.getAttribute('data-navigation-focus-key');
  await target.scrollIntoViewIfNeeded();
  const topBefore = await target.evaluate((element) => {
    const scroller = element.closest('#main-content')?.querySelector(':scope > div.overflow-y-auto');
    return scroller ? element.getBoundingClientRect().top - scroller.getBoundingClientRect().top : null;
  });
  expect(topBefore).not.toBeNull();

  await target.click();
  await expect(page).toHaveURL(/#\/archive\/[^/?]+$/);
  // The URL changes before the detail mounts. The list still has a Back to top button.
  await expect(page.locator('#theory-search-input')).not.toBeAttached();
  await expect(page.getByRole('button', { name: /back|zurück/i })).toBeVisible();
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

test('Archive restores a pending search and loaded range after a detail return', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/#/archive');
  await dismissOnboarding(page);
  await page.clock.runFor(301);
  await pauseClock(page);

  const search = page.locator('#theory-search-input');
  const records = page.locator('#main-content a[href*="/archive/"]');
  const loadMore = page.getByRole('button', { name: /load additional records|weitere datensätze|weitere einträge/i });
  await loadMore.click();
  await expect(records).toHaveCount(24);
  const initialRecordLinks = await records.evaluateAll((elements) =>
    elements.map((element) => (element as HTMLAnchorElement).getAttribute('href')),
  );

  await search.fill('e');
  await page.clock.runFor(1);
  await expect(search).toHaveValue('e');
  await expect(records).toHaveCount(24);
  const pendingRecordLinks = await records.evaluateAll((elements) =>
    elements.map((element) => (element as HTMLAnchorElement).getAttribute('href')),
  );
  expect(pendingRecordLinks).toEqual(initialRecordLinks);
  await records.first().click();
  await expect(page).toHaveURL(/#\/archive\/[^/?]+$/);
  // The URL changes before the detail mounts. The list still has a Back to top button.
  await expect(page.locator('#theory-search-input')).not.toBeAttached();
  await expect(page.getByRole('button', { name: /back|zurück/i })).toBeVisible();
  await page.goBack();

  await expect(page).toHaveURL(/#\/archive$/);
  await expect(search).toHaveValue('e');
  await expect(records).toHaveCount(24);
  await page.clock.runFor(301);
  await expect(records).toHaveCount(24);
  await expect(loadMore).toBeVisible();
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
  const relatedTitle = (await relatedLink.innerText()).trim();
  await relatedLink.click();
  await expect(page).toHaveURL(/#\/archive\/[^/?]+$/);
  expect(new URL(page.url()).hash).not.toBe(previousDetail);
  // The URL changes before the related detail replaces the first one, and both have a Back button.
  await expect(page.locator('#main-content').getByRole('heading', { level: 1, name: relatedTitle })).toBeVisible();
  await page.getByRole('button', { name: /back|zurück/i }).click();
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
  await expect(search).not.toBeAttached();
  await page.getByRole('button', { name: /back|zurück/i }).evaluate((element) => {
    (element as HTMLButtonElement).click();
  });
  await expect(page).toHaveURL(/#\/authors$/);

  await expect(search).toHaveValue(authorName);
  await expect(listView).toHaveClass(/bg-slate-800/);
  await expect(row.locator('button')).toBeFocused();
});

test('Authors resets the loaded range when a dossier opens during search debounce', async ({ page }) => {
  await page.clock.install();
  await page.goto('/#/authors');
  await dismissOnboarding(page);
  await page.clock.runFor(301);
  await pauseClock(page);
  await page.getByRole('button', { name: /list view|ansichtsmodus: liste|listenansicht/i }).click();

  const search = page.locator('#main-content input[type="text"]').first();
  const headings = page.locator('#main-content [data-navigation-anchor] h3');
  const loadMore = page.getByRole('button', { name: /load more profiles|mehr profile laden/i });

  // Activate one batch without scrolling the sentinel into the auto-load margin.
  await loadMore.press('Enter');
  await expect(headings).toHaveCount(24);
  const previousHeadings = await headings.allTextContents();
  await search.fill('e');
  await page.clock.runFor(1);
  await expect(search).toHaveValue('e');
  await expect(headings).toHaveCount(12);
  await expect(headings).toHaveText(previousHeadings.slice(0, 12));
  const targetHeading = headings.first();
  await expect(targetHeading).toBeVisible();
  await targetHeading.locator('xpath=../../..').locator('button').click();
  await expect(page).toHaveURL(/#\/authors\/[^/?]+$/);
  await expect(search).not.toBeAttached();
  await page.getByRole('button', { name: /back|zurück/i }).evaluate((element) => {
    (element as HTMLButtonElement).click();
  });
  await expect(page).toHaveURL(/#\/authors$/);
  await expect(search).toHaveValue('e');
  await expect(headings).toHaveCount(12);
  await expect(loadMore).toBeVisible();
});

test('Authors restores matching rows and focus for independent history entries', async ({ page }) => {
  await page.goto('/#/authors');
  await dismissOnboarding(page);
  await page.getByRole('button', { name: /list view|ansichtsmodus: liste|listenansicht/i }).click();

  const search = page.locator('#main-content input[type="text"]').first();
  const headings = page.locator('#main-content [data-navigation-anchor] h3');
  const firstName = await headings.first().innerText();
  await search.fill(firstName);
  await expect(headings).toHaveCount(1);
  const firstRow = headings.first().locator('xpath=../../..').locator('button');
  const firstFocusKey = await firstRow.getAttribute('data-navigation-focus-key');
  await firstRow.focus();
  await page.evaluate(() => document.getElementById('route-scroll-container')?.dispatchEvent(new Event('scroll')));

  await page.evaluate(() => {
    const state = window.history.state as { idx?: number; key?: string } | null;
    const nextState = {
      ...(state ?? {}),
      key: 'alternate-authors-entry',
      idx: (typeof state?.idx === 'number' ? state.idx : 0) + 1,
    };
    window.history.pushState(nextState, '', `${window.location.pathname}#/authors?entry=alternate`);
    window.dispatchEvent(new PopStateEvent('popstate', { state: nextState }));
  });
  await expect(page).toHaveURL(/#\/authors\?entry=alternate$/);
  await expect(search).toHaveValue('');

  const secondName = await headings.nth(1).innerText();
  await search.fill(secondName);
  await expect(headings).toHaveCount(1);
  await headings.first().locator('xpath=../../..').locator('button').focus();
  await page.evaluate(() => document.getElementById('route-scroll-container')?.dispatchEvent(new Event('scroll')));
  await page.goBack();

  await expect(page).toHaveURL(/#\/authors$/);
  await expect(search).toHaveValue(firstName);
  await expect(headings).toHaveCount(1);
  if (!firstFocusKey) throw new Error('Expected the saved Author row to expose its focus key');
  await expect(page.locator(`[data-navigation-focus-key="${firstFocusKey}"]`)).toBeFocused();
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

test('Media Culture restores filters, scroll position, and focus on explicit Back and browser Back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#/media');
  await dismissOnboarding(page);

  const movieChip = page.getByRole('button', { name: /^movies$|^filme$/i });
  await movieChip.click();
  await expect(movieChip).toHaveAttribute('aria-pressed', 'true');

  const cards = page.locator('#main-content [data-navigation-focus-key^="media:"]');
  await expect(cards.first()).toBeVisible();
  const targetCard = (await cards.count()) > 1 ? cards.nth(1) : cards.first();
  const focusKey = await targetCard.getAttribute('data-navigation-focus-key');
  if (!focusKey) throw new Error('Expected Media card to expose its focus key');

  await targetCard.focus();
  await targetCard.click();
  await expect(page).toHaveURL(/#\/media\/[^/]+$/);

  await page.getByRole('button', { name: /back to|zurück/i }).click();
  await expect(page).toHaveURL(/#\/media$/);
  await expect(movieChip).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(`[data-navigation-focus-key="${focusKey}"]`)).toBeFocused();

  await page.locator(`[data-navigation-focus-key="${focusKey}"]`).click();
  await expect(page).toHaveURL(/#\/media\/[^/]+$/);
  await expect(page.getByRole('button', { name: /back|zurück/i })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#\/media$/);
  await expect(movieChip).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(`[data-navigation-focus-key="${focusKey}"]`)).toBeFocused();
});

test('Archive keeps the restored anchor locked across post-mount layout reflow and yields to user scroll', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#/archive');
  await dismissOnboarding(page);

  const cards = page.locator('#main-content [data-navigation-anchor]');
  await expect(cards.nth(5)).toBeVisible();
  const anchorEl = cards.nth(5);
  const anchorId = await anchorEl.getAttribute('data-navigation-anchor');
  if (!anchorId) throw new Error('Expected Archive card to expose data-navigation-anchor');

  // Scroll down so card 5 sits partway down the viewport
  await anchorEl.scrollIntoViewIfNeeded();
  await page.locator('#route-scroll-container').evaluate((el) => { el.scrollTop += 120; });
  const beforeTop = await anchorEl.evaluate((el) => el.getBoundingClientRect().top);

  await anchorEl.locator('a').first().click();
  await expect(page).toHaveURL(/#\/archive\/[^/]+$/);

  // Control timers deterministically so runner latency cannot expire the 1200ms stabilization window
  await page.clock.install();
  await page.getByRole('button', { name: /back|zurück/i }).click();
  await expect(page).toHaveURL(/#\/archive$/);

  const restoredAnchor = page.locator(`#main-content [data-navigation-anchor="${anchorId}"]`);
  await expect(restoredAnchor).toBeVisible();

  // Simulate async content expansion (+160px) above the grid within the controlled settling window
  await page.evaluate(() => {
    const container = document.getElementById('route-scroll-container');
    const firstChild = container?.firstElementChild;
    if (!firstChild) return;
    const spacer = document.createElement('div');
    spacer.id = 'e2e-reflow-spacer';
    spacer.style.height = '160px';
    firstChild.prepend(spacer);
  });
  await page.clock.runFor(64);

  await expect.poll(async () => {
    const afterReflowTop = await restoredAnchor.evaluate((el) => el.getBoundingClientRect().top);
    return Math.abs(afterReflowTop - beforeTop);
  }).toBeLessThanOrEqual(6);

  // User wheel scroll immediately cancels stabilization so subsequent reflow does not snap back
  await page.locator('#route-scroll-container').dispatchEvent('wheel');
  const userScrollTop = await page.locator('#route-scroll-container').evaluate((el) => {
    el.scrollTop = 40;
    return el.scrollTop;
  });
  await page.evaluate(() => {
    const spacer = document.getElementById('e2e-reflow-spacer');
    if (spacer) spacer.style.height = '320px';
  });
  await page.clock.runFor(64);

  const finalScrollTop = await page.locator('#route-scroll-container').evaluate((el) => el.scrollTop);
  expect(finalScrollTop).toBe(userScrollTop);
});

test('Archive auto-loads additional batches on user scroll without manual clicks and restores auto-loaded range on return (#472)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/archive');
  await dismissOnboarding(page);

  const records = page.locator('#main-content a[href*="/archive/"]');
  await expect(records).toHaveCount(12);

  // Control timers deterministically so runner latency cannot expire the 800ms wheel-intent window
  const container = page.locator('#route-scroll-container');
  await page.clock.install();
  await container.dispatchEvent('wheel', { deltaY: 200 });
  await container.evaluate((el) => {
    el.scrollTop = el.scrollHeight - el.clientHeight - 40;
  });
  await page.clock.runFor(16);

  await expect(records).toHaveCount(24);

  // Open an auto-loaded record beyond the first batch and verify Back restores the expanded range
  const target = records.nth(14);
  const targetHref = await target.getAttribute('href');
  await target.click();
  await expect(page).toHaveURL(/#\/archive\/[^/?]+$/);
  await page.getByRole('button', { name: /back|zurück/i }).click();
  await expect(page).toHaveURL(/#\/archive$/);
  await expect(records).toHaveCount(24);
  if (targetHref) {
    await expect(page.locator(`#main-content a[href="${targetHref}"]`)).toBeVisible();
  }

  // Back to top returns the scroll container cleanly to scrollTop 0
  const backToTop = page.getByRole('button', { name: /back to top|nach oben/i });
  await expect(backToTop).toBeVisible();
  await backToTop.click();
  await expect.poll(async () => container.evaluate((el) => el.scrollTop)).toBe(0);
});
