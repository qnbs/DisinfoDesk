// Screenshots and films of the real app, for any commit that is served at SNAPSHOT_BASE.
// They show surfaces as they were, are and become (docs/CREATIVE_AUDIT_2026-12-02.md, section 6), so they must work
// with old and new versions alike: a boot console or a dialog, a language step or none. The films show what a
// screenshot cannot: the first start, entrances, hover effects and the ambience, and the same with reduced motion.
// Usage: SNAPSHOT_BASE=http://localhost:8000/DisinfoDesk/ node scripts/visual/snapshots.mjs <out-dir>
// To look at a change only (skill `verify`):
//   SNAPSHOT_ROUTES=archive,settings        pages, `dashboard` for the start page
//   SNAPSHOT_SCREENS=3                      how far to scroll down on chosen pages (to the end unless set)
//   SNAPSHOT_CELLS=dark-de-desktop,light-en-mobile   combinations of appearance, language and size
//   SNAPSHOT_FILMS=false                    no films
//   SNAPSHOT_CALM=true                      reduced motion, for a slow computer
//   REQUIRE_CLEAN_CONSOLE=true              fail on errors in the console
/* global console, document, location, localStorage, HTMLInputElement, URL */
import { mkdirSync, rmSync } from 'node:fs';
import process from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from '@playwright/test';

const BASE = (process.env.SNAPSHOT_BASE ?? 'http://localhost:8000/DisinfoDesk/').replace(/\/*$/, '/');
const OUT = process.argv[2] ?? 'snapshots';
const listOf = (value) => (value ?? '').split(',').map((item) => item.trim()).filter(Boolean);
const CHOSEN_ROUTES = listOf(process.env.SNAPSHOT_ROUTES).map((route) => (route === 'dashboard' ? '' : route));
const ROUTES = CHOSEN_ROUTES.length > 0
  ? CHOSEN_ROUTES
  : ['', 'archive', 'archive/t11', 'dangerous', 'satire', 'chat', 'database', 'settings', 'help'];
/** Pages scroll inside the app, so `fullPage` shows only the first screen. Chosen pages are scrolled to the end. */
const SCREENS = CHOSEN_ROUTES.length > 0 ? Number(process.env.SNAPSHOT_SCREENS ?? Infinity) : 1;
const CELLS = listOf(process.env.SNAPSHOT_CELLS);
/** Without a graphics card, a picture of the moving console can take longer than Playwright waits. */
const CALM = process.env.SNAPSHOT_CALM === 'true';
// laptop: the narrowest desktop layout (lg, sidebar shown), where side panels are tightest.
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, laptop: { width: 1024, height: 768 }, mobile: { width: 390, height: 844 } };
const LANGUAGES = {
  de: { locale: 'de-DE', label: /deutsch/i, interfaceTab: /interface/i },
  en: { locale: 'en-US', label: /english/i, interfaceTab: /interface/i },
};
const APPEARANCES = ['dark', 'light'];
const REQUIRE_APPEARANCE = process.env.REQUIRE_APPEARANCE === 'true';
/** Moments of the first start, in milliseconds after the page loaded. */
const FIRST_START = [400, 1500, 3500];
/** The films: the first start and a walk through every route. */
const FILMS = [
  { name: 'film-en-desktop', language: 'en', viewport: 'desktop' },
  { name: 'film-en-desktop-light', language: 'en', viewport: 'desktop', appearance: 'light' },
  { name: 'film-de-mobile', language: 'de', viewport: 'mobile' },
  { name: 'film-en-desktop-reduced-motion', language: 'en', viewport: 'desktop', reducedMotion: 'reduce' },
];
/** Long enough for a boot console to finish on its own, so that the film shows it whole. */
const BOOT_MS = 7000;
/** The longest an onboarding may take, the old one with its tour included. */
const ONBOARDING_MS = 90_000;

/** One step through the onboarding, in the page. Returns what it did. */
const onboardingStep = (languageLabel) => {
  // Versions before #319 show a boot console first; it waits with this cursor and has no main content yet.
  const booting = () => document.querySelector('.cursor-wait') !== null || document.querySelector('main') === null;
  const dialog = document.querySelector('[role="dialog"], dialog[open]');
  if (!dialog) return booting() ? 'booting' : 'none';
  const buttons = [...dialog.querySelectorAll('button')];
  const language = buttons.find((el) => !el.dataset.snapshotChosen && new RegExp(languageLabel, 'i').test(el.textContent));
  const box = [...dialog.querySelectorAll('input[type="checkbox"]')].find((el) => !el.checked);
  const next = buttons.find((el) => !el.disabled && /weiter|continue|next|start|los|begin|init|verstanden|got it|akzept|accept/i.test(el.textContent));
  // The first that applies, in the order of the steps: language, consent, continue.
  const [kind, target] = [['language', language], ['checkbox', box], ['button', next], ['waiting', null]].find(([, el]) => el !== undefined);
  if (target) target.dataset.snapshotChosen = 'yes';
  target?.click();
  return kind;
};

/** `pace`: the pause after each step, longer in films so that every step can be seen. */
async function completeOnboarding(page, languageLabel, pace = 350) {
  const deadline = Date.now() + ONBOARDING_MS;
  let quietSteps = 0;
  while (Date.now() < deadline) {
    const step = await page.evaluate(onboardingStep, languageLabel.source).catch(() => 'waiting');
    quietSteps = step === 'none' ? quietSteps + 1 : 0;
    // Let lazy post-onboarding dialogs mount; onboardingStep also dismisses the What's New dialog.
    if (quietSteps >= 5) return;
    await sleep(['waiting', 'none', 'booting'].includes(step) ? 700 : pace);
  }
  throw new Error(`the onboarding did not finish within ${ONBOARDING_MS / 1000} s`);
}

async function waitForAppearance(page, appearance) {
  await page.waitForFunction((value) => {
    const input = document.querySelector(`input[name="appearancePreference"][value="${value}"]`);
    return input instanceof HTMLInputElement && input.checked && document.documentElement.dataset.appearance === value;
  }, appearance);
}

function appearanceUnsupportedFallback(appearance) {
  if (REQUIRE_APPEARANCE) throw new Error(`The target does not expose the ${appearance} appearance control`);
  return appearance === 'dark';
}

/** Use the real Settings control so the capture includes the persisted application preference. */
async function selectAppearance(page, appearance, interfaceTabLabel) {
  await page.evaluate(() => { location.hash = '#/settings'; });
  const interfaceTab = page.getByRole('tab', { name: interfaceTabLabel });
  const settingsReady = await interfaceTab.waitFor({ state: 'visible', timeout: 15_000 }).then(() => true).catch(() => false);
  if (!settingsReady) return appearanceUnsupportedFallback(appearance);
  await interfaceTab.click();
  const radio = page.locator(`input[name="appearancePreference"][value="${appearance}"]`);
  const controlReady = await radio.waitFor({ state: 'attached', timeout: 15_000 }).then(() => true).catch(() => false);
  if (!controlReady) return appearanceUnsupportedFallback(appearance);
  await radio.check();
  await waitForAppearance(page, appearance);
  const expectedHints = { dark: [null, 'dark'], light: ['light'] };
  await page.waitForFunction(
    (hints) => hints.includes(localStorage.getItem('disinfodesk:appearance-preference')),
    expectedHints[appearance],
  );
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitForAppearance(page, appearance);
  return true;
}

async function captureFirstStart(page, language, appearance, viewport) {
  if (language !== 'de' || appearance !== 'dark') return;
  const started = Date.now();
  for (const moment of FIRST_START) {
    await sleep(Math.max(0, moment - (Date.now() - started)));
    await shoot(page, `${viewport}-first-start-${moment}ms`);
  }
}

async function shoot(page, name) {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true, animations: CALM ? 'disabled' : 'allow' });
  console.log(`saved ${name}.png`);
}

/** Scrolls one screen down, a little less so that no line is lost. Returns false at the end of the page. */
const scrollOneScreen = () => {
  const area = document.getElementById('route-scroll-container');
  if (!area) return false;
  const before = area.scrollTop;
  area.scrollTo({ top: before + area.clientHeight * 0.85, behavior: 'instant' });
  return area.scrollTop > before + 1;
};

async function shootScreens(page, name) {
  await shoot(page, name);
  for (let screen = 2; screen <= SCREENS && await page.evaluate(scrollOneScreen); screen += 1) {
    await sleep(600);
    await shoot(page, `${name}-${screen}`);
  }
}

/** The app leads from an unknown address to the start page, whose picture would then carry the wrong name. */
async function requireRoute(page, route) {
  const hash = await page.evaluate(() => location.hash);
  if (CHOSEN_ROUTES.length > 0 && hash.replace(/^#\/?/, '') !== route) throw new Error(`"${route}" is not a page; the app went to ${hash}`);
}

/** Use the same hash-route transition for stills and films. */
async function navigateToRoute(page, route) {
  await page.evaluate((target) => { location.hash = `#/${target}`; }, route);
}

/** A reload can reopen the release notes after the appearance control has mounted. */
async function dismissReleaseNotes(page) {
  const dialog = page.locator('dialog[open][aria-labelledby="whats-new-modal-title"]');
  if (await dialog.isVisible()) {
    await dialog.getByRole('button', { name: /^(got it|verstanden)$/i }).click();
  }
  await dialog.waitFor({ state: 'hidden' });
}

/** Errors that the app reported while it was used. A set, because a page can repeat the same one many times. */
const consoleErrors = new Set();

function watchConsole(page, cell) {
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.add(`${cell}: ${message.text()} (${new URL(page.url()).hash || '#/'})`);
  });
  page.on('pageerror', (error) => consoleErrors.add(`${cell}: ${error.message}`));
}

async function capture(browser, language, viewport, appearance) {
  const { locale, label, interfaceTab } = LANGUAGES[language];
  const context = await browser.newContext({ locale, viewport: VIEWPORTS[viewport], colorScheme: appearance, reducedMotion: CALM ? 'reduce' : 'no-preference' });
  try {
    const page = await context.newPage();
    watchConsole(page, `${appearance}-${language}-${viewport}`);
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    // Every version starts in German until the language is chosen; preserve those frames for the default dark mode.
    // Whoever chooses pages wants to see only those.
    if (CHOSEN_ROUTES.length === 0) await captureFirstStart(page, language, appearance, viewport);
    await completeOnboarding(page, label);
    if (!(await selectAppearance(page, appearance, interfaceTab))) {
      console.log(`skipped ${appearance} captures; target predates the appearance control`);
      return;
    }
    for (const route of ROUTES) {
      await navigateToRoute(page, route);
      await page.waitForLoadState('networkidle').catch(() => undefined);
      await sleep(1200);
      await dismissReleaseNotes(page);
      await requireRoute(page, route);
      await shootScreens(page, `${appearance}-${language}-${viewport}-${(route || 'dashboard').replace(/\//g, '-')}`);
    }
  } finally {
    await context.close();
  }
}

/** Points at each link of the navigation in turn: hover effects such as the rattling skull. */
async function hoverNavigation(page) {
  for (const link of await page.locator('nav a[href*="#/"]').all()) {
    await link.hover({ timeout: 2000 }).catch(() => undefined);
    await sleep(450);
  }
}

async function film(browser, { name, language, viewport, appearance = 'dark', reducedMotion = 'no-preference' }) {
  const { locale, label, interfaceTab } = LANGUAGES[language];
  const size = VIEWPORTS[viewport];
  const context = await browser.newContext({ locale, viewport: size, colorScheme: appearance, reducedMotion, recordVideo: { dir: `${OUT}/.raw`, size } });
  const page = await context.newPage();
  watchConsole(page, name);
  try {
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await sleep(BOOT_MS);
    await completeOnboarding(page, label, 1400);
    if (!(await selectAppearance(page, appearance, interfaceTab))) {
      console.log(`skipped ${name}; target predates the appearance control`);
      return;
    }
    await sleep(4000);
    await dismissReleaseNotes(page);
    if (viewport === 'desktop') await hoverNavigation(page);
    for (const route of ROUTES) {
      await navigateToRoute(page, route);
      await sleep(2800);
      await dismissReleaseNotes(page);
    }
  } finally {
    await context.close();
  }
  await page.video()?.saveAs(`${OUT}/${name}.webm`);
  console.log(`saved ${name}.webm`);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
let failed = false;
try {
  const captureMatrix = Object.keys(LANGUAGES).flatMap((language) =>
    Object.keys(VIEWPORTS).flatMap((viewport) => APPEARANCES.map((appearance) => ({ language, viewport, appearance }))),
  ).filter(({ language, viewport, appearance }) => CELLS.length === 0 || CELLS.includes(`${appearance}-${language}-${viewport}`));
  if (captureMatrix.length === 0) throw new Error(`SNAPSHOT_CELLS matches nothing: ${CELLS.join(', ')}`);
  for (const { language, viewport, appearance } of captureMatrix) {
    await capture(browser, language, viewport, appearance).catch((error) => {
      failed = true;
      console.error(`${appearance}-${language}-${viewport}: ${error.message}`);
    });
  }
  for (const spec of process.env.SNAPSHOT_FILMS === 'false' ? [] : FILMS) {
    await film(browser, spec).catch((error) => {
      failed = true;
      console.error(`${spec.name}: ${error.message}`);
    });
  }
} finally {
  await browser.close();
  rmSync(`${OUT}/.raw`, { recursive: true, force: true });
}
for (const message of consoleErrors) console.error(`console error – ${message}`);
if (consoleErrors.size === 0 && !failed) console.log('no errors in the console');
if (process.env.REQUIRE_CLEAN_CONSOLE === 'true' && consoleErrors.size > 0) failed = true;
process.exitCode = failed ? 1 : 0;
