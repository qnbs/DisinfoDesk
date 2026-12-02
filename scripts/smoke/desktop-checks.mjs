// What every desktop build must prove, independent of how it is driven.
// `inPage(fn, arg)` runs the function inside the app's page and resolves to its result.
/* global console, document, getComputedStyle, indexedDB, location, URL */
import { setTimeout as sleep } from 'node:timers/promises';

const PROBE_TIMEOUT_MS = 10_000;

/** A failure that retrying cannot repair, such as the error page of a route: `until` ends with it at once. */
class PageFailure extends Error {}

/** A probe that never settles counts as failed, so it cannot outlive the deadline. */
async function attempt(probe, timeoutMs) {
  const expired = sleep(timeoutMs, { failed: 'no answer' }, { ref: false });
  return Promise.race([probe(), expired]).catch((error) => {
    if (error instanceof PageFailure) throw error;
    return { failed: error.message };
  });
}

export async function until(label, probe, timeoutMs = 45_000, probeTimeoutMs = PROBE_TIMEOUT_MS) {
  const deadline = Date.now() + timeoutMs;
  let last;
  while (Date.now() < deadline) {
    last = await attempt(async () => probe(), probeTimeoutMs);
    if (last && !last.failed) return last;
    await sleep(500);
  }
  throw new Error(`Timed out: ${label} (last: ${JSON.stringify(last)})`);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
  console.log(`ok: ${message}`);
}

const heading = () => document.querySelector('#main-content h1')?.textContent ?? '';
/** The message of the error page, if a route failed; an empty string otherwise. */
const routeError = () => document.querySelector('#route-error')?.textContent ?? '';
const isRendered = () => (document.querySelector('#root')?.childElementCount ?? 0) > 0;
const goTo = (route) => { location.hash = `#/${route}`; };
const hasConsentDialog = () => document.querySelector('[role="dialog"] input[type="checkbox"]') !== null;
const hasStyles = () => getComputedStyle(document.body).margin === '0px';
const entryAssets = () =>
  [...document.querySelectorAll('script[src],link[rel=stylesheet]')]
    .map((element) => new URL(element.src || element.href))
    .filter((url) => url.origin === location.origin)
    .map((url) => url.pathname);

/** One onboarding interaction. The routes stay empty until age and privacy are accepted. */
const onboardingStep = () => {
  const dialog = document.querySelector('[role="dialog"], dialog[open]');
  if (!dialog) return 'none';
  const box = dialog.querySelector('input[type="checkbox"]');
  if (box && !box.checked) {
    box.click();
    return 'checkbox';
  }
  // The intro console of the first start offers a skip; with reduced motion it does not continue by itself.
  const label = /weiter|next|continue|start|los|begin|init|verstanden|got it|überspringen|skip/i;
  const button = [...dialog.querySelectorAll('button')].find((el) => !el.disabled && label.test(el.textContent));
  button?.click();
  return button ? 'button' : 'waiting';
};

/** True once the settings record has been written after the given time. */
const isStoredSince = (since) =>
  new Promise((resolve) => {
    const open = indexedDB.open('DisinfoDesk_Vault');
    open.onerror = () => resolve(false);
    open.onsuccess = () => {
      const read = open.result.transaction(['app_state']).objectStore('app_state').get('persist:root_settings');
      read.onerror = () => resolve(false);
      read.onsuccess = () => {
        open.result.close();
        resolve((read.result?.timestamp ?? 0) >= since);
      };
    };
  });

async function completeOnboarding(inPage) {
  let sawDialog = false;
  await until('onboarding completed', async () => {
    const step = await inPage(onboardingStep);
    sawDialog ||= step !== 'none';
    return sawDialog && step === 'none' && inPage(heading);
  }, 90_000);
}

async function checkRoutes(inPage) {
  const headings = [await inPage(heading)];
  for (const route of ['archive', 'media', 'authors', 'settings', 'help']) {
    const previous = headings.at(-1);
    await inPage(goTo, route);
    headings.push(await until(`route ${route}`, async () => {
      // Only the text of the error page ends the wait; a probe that failed is retried like any other.
      const failure = await inPage(routeError);
      if (typeof failure === 'string' && failure !== '') throw new PageFailure(`route ${route} failed: ${failure}`);
      const current = await inPage(heading);
      return current !== previous && current;
    }));
    assert(true, `route ${route} renders "${headings.at(-1)}"`);
  }
  assert(new Set(headings).size === headings.length, 'every route has its own heading');
}

export async function checkFirstStart(inPage) {
  await until('app renders', () => inPage(isRendered));
  assert(true, 'the app renders into #root');

  const assets = await inPage(entryAssets);
  assert(assets.length > 1, `entry assets are referenced (${assets.length})`);
  assert(assets.every((path) => path.startsWith('/assets/')), 'assets use the root base path');
  assert(await inPage(hasStyles), 'the stylesheet is applied');

  const consentGivenAt = Date.now();
  await completeOnboarding(inPage);
  assert(true, 'onboarding can be completed and the guarded content appears');
  await checkRoutes(inPage);
  await until('settings are stored', () => inPage(isStoredSince, consentGivenAt));
}

export async function checkRestart(inPage) {
  await until('content after restart', () => inPage(heading));
  assert(!(await inPage(hasConsentDialog)), 'the second start keeps the stored consent and shows content');
}
