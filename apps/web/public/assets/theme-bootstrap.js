/* global window, document, navigator, MutationObserver, URL */
/* Apply the saved preference before the stylesheet renders and guard against silent blank-root boot failures (#516). */
(() => {
  const APPEARANCE_KEY = 'disinfodesk:appearance-preference';
  const LANGUAGE_KEY = 'disinfodesk:language-preference';
  const OWN_CACHE_PREFIX = 'disinfodesk-';
  const RECOVERY_SELECTOR = '[data-boot-recovery="true"]';
  const VALID_PREFERENCES = new Set(['dark', 'light', 'system']);
  const VALID_LANGUAGES = new Set(['de', 'en']);
  const BOOT_TIMEOUT_MS = 10000;
  const ERROR_GRACE_MS = 350;

  function readStorageValue(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function readAppearancePreference() {
    const stored = readStorageValue(APPEARANCE_KEY);
    return stored && VALID_PREFERENCES.has(stored) ? stored : 'dark';
  }

  function resolveAppearance(preference) {
    if (preference !== 'system') return preference;
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    return prefersDark ? 'dark' : 'light';
  }

  function applySavedAppearance() {
    const appearance = resolveAppearance(readAppearancePreference());
    document.documentElement.dataset.appearance = appearance;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = appearance === 'dark' ? '#020617' : '#f5f7fb';
  }

  function normalizeScopeUrl(rawUrl) {
    return rawUrl.endsWith('/') ? rawUrl : `${rawUrl}/`;
  }

  function resolveAppScope() {
    try {
      const scriptSrc = document.currentScript?.src;
      if (scriptSrc) return normalizeScopeUrl(new URL('../', scriptSrc).href);
      const pageHref = window.location?.href;
      if (pageHref) return normalizeScopeUrl(new URL('./', pageHref).href);
    } catch {
      return null;
    }
    return null;
  }

  function isOwnRegistration(registration, appScope) {
    if (!appScope || !registration) return false;
    if (typeof registration.scope !== 'string') return false;
    return normalizeScopeUrl(registration.scope) === appScope;
  }

  function isOwnCache(cacheName, appScope) {
    if (cacheName.startsWith(OWN_CACHE_PREFIX)) return true;
    return Boolean(appScope && cacheName.endsWith(appScope));
  }

  const DOCUMENT_TITLES = {
    en: 'DisinfoDesk: The Encyclopedia',
    de: 'DisinfoDesk: Das Lexikon',
  };

  function parseSupportedLanguage(raw) {
    if (typeof raw !== 'string') return null;
    const normalized = raw.trim().toLowerCase();
    if (normalized === 'en' || normalized.startsWith('en-')) return 'en';
    if (normalized === 'de' || normalized.startsWith('de-')) return 'de';
    return null;
  }

  function readBrowserLanguage() {
    if (typeof navigator === 'undefined') return 'en';
    const list = navigator.languages && navigator.languages.length > 0
      ? navigator.languages
      : navigator.language
        ? [navigator.language]
        : [];
    for (const tag of list) {
      const parsed = parseSupportedLanguage(tag);
      if (parsed) return parsed;
    }
    return 'en';
  }

  function readRecoveryLanguage() {
    const stored = readStorageValue(LANGUAGE_KEY);
    if (stored && VALID_LANGUAGES.has(stored)) return stored;
    return readBrowserLanguage();
  }

  function applyResolvedLanguage() {
    const lang = readRecoveryLanguage();
    document.documentElement.lang = lang;
    if (typeof document.title === 'string') {
      document.title = DOCUMENT_TITLES[lang];
    }
  }

  function copyForRecovery() {
    if (readRecoveryLanguage() === 'en') {
      return {
        title: 'DisinfoDesk could not finish loading',
        body: 'A required application module did not load cleanly (for example during a deployment update or stale browser cache). Your saved local Vault and IndexedDB data remain untouched.',
        reload: 'Reload page',
        refreshCache: 'Refresh app cache & reload',
      };
    }
    return {
      title: 'DisinfoDesk konnte nicht vollständig geladen werden',
      body: 'Ein benötigtes Programmmodul wurde nicht vollständig geladen (z. B. während einer Bereitstellung oder durch einen veralteten Browser-Cache). Deine lokal gespeicherten Tresor- und IndexedDB-Daten bleiben unverändert.',
      reload: 'Seite neu laden',
      refreshCache: 'App-Cache erneuern & neu laden',
    };
  }

  async function findOwnRegistration(appScope) {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
    const registrations = await navigator.serviceWorker.getRegistrations();
    return registrations.find((reg) => isOwnRegistration(reg, appScope)) ?? null;
  }

  function armSingleShotReload(deadlineMs, onCleanup) {
    let reloaded = false;
    let timerId = 0;
    const triggerReload = () => {
      if (reloaded) return;
      reloaded = true;
      window.clearTimeout?.(timerId);
      onCleanup();
      window.location.reload();
    };
    timerId = window.setTimeout(triggerReload, deadlineMs);
    return triggerReload;
  }

  function handleWorkerState(registration, worker, callbacks) {
    if (worker.state === 'installed') {
      callbacks.onInstalled(registration.waiting || worker);
      return true;
    }
    if (worker.state === 'redundant') {
      callbacks.onFailed();
      return true;
    }
    return false;
  }

  function attachWorkerObserver(registration, worker, callbacks, cleanups) {
    if (!worker || handleWorkerState(registration, worker, callbacks)) return;
    const onStateChange = () => {
      handleWorkerState(registration, worker, callbacks);
    };
    worker.addEventListener('statechange', onStateChange);
    cleanups.push(() => worker.removeEventListener?.('statechange', onStateChange));
  }

  function watchInstallingWorker(registration, callbacks) {
    const cleanups = [];
    const onUpdateFound = () => attachWorkerObserver(registration, registration.installing, callbacks, cleanups);
    attachWorkerObserver(registration, registration.installing, callbacks, cleanups);
    registration.addEventListener?.('updatefound', onUpdateFound);
    cleanups.push(() => registration.removeEventListener?.('updatefound', onUpdateFound));
    return () => {
      while (cleanups.length > 0) cleanups.pop()?.();
    };
  }

  async function updateAndActivateWorker(own, activateWorker, triggerReload, setCleanup) {
    let activationStarted = false;
    const activateOnce = (worker) => {
      if (activationStarted) return;
      activationStarted = true;
      activateWorker(worker);
    };

    setCleanup(
      watchInstallingWorker(own, {
        onInstalled: activateOnce,
        onFailed: () => {
          if (!activationStarted) triggerReload();
        },
      }),
    );

    await own.update();
    if (own.waiting) {
      activateOnce(own.waiting);
      return;
    }
    if (!own.installing && !activationStarted) triggerReload();
  }

  async function reloadWithWaitingWorker(appScope) {
    let cleanupListeners = () => undefined;
    const triggerReload = armSingleShotReload(2500, () => cleanupListeners());
    const activateWorker = (worker) => {
      navigator.serviceWorker.addEventListener('controllerchange', triggerReload, { once: true });
      worker.postMessage({ type: 'SKIP_WAITING' });
    };

    try {
      const own = await findOwnRegistration(appScope);
      if (!own) {
        triggerReload();
        return;
      }
      if (own.waiting) {
        activateWorker(own.waiting);
        return;
      }
      await updateAndActivateWorker(own, activateWorker, triggerReload, (fn) => {
        cleanupListeners = fn;
      });
    } catch {
      triggerReload();
    }
  }

  async function unregisterOwnWorkers(appScope) {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const registrations = await navigator.serviceWorker.getRegistrations();
    const own = registrations.filter((reg) => isOwnRegistration(reg, appScope));
    await Promise.all(own.map((reg) => reg.unregister()));
  }

  async function deleteOwnCaches(appScope) {
    if (!('caches' in window)) return;
    const keys = await window.caches.keys();
    const own = keys.filter((key) => isOwnCache(key, appScope));
    await Promise.all(own.map((key) => window.caches.delete(key)));
  }

  async function refreshAppCacheAndReload(appScope) {
    try {
      await Promise.all([unregisterOwnWorkers(appScope), deleteOwnCaches(appScope)]);
    } catch {
      // Fall through to a standard reload if Cache Storage or SW APIs are restricted.
    }
    window.location.reload();
  }

  function createActionButton(label, primary, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = primary ? 'boot-recovery__btn boot-recovery__btn--primary' : 'boot-recovery__btn';
    button.textContent = label;
    button.addEventListener('click', () => onClick(button));
    return button;
  }

  function isAppMounted() {
    const root = document.getElementById('root');
    return Boolean(root && root.childElementCount > 0);
  }

  function removeBootRecovery() {
    document.querySelector(RECOVERY_SELECTOR)?.remove();
  }

  function renderBootRecovery(appScope) {
    const host = document.body;
    if (!host || isAppMounted()) return false;
    if (document.querySelector(RECOVERY_SELECTOR)) return false;

    const text = copyForRecovery();
    const main = document.createElement('main');
    main.className = 'boot-recovery';
    main.dataset.bootRecovery = 'true';
    main.setAttribute('role', 'alert');

    const card = document.createElement('section');
    card.className = 'boot-recovery__card';

    const heading = document.createElement('h1');
    heading.className = 'boot-recovery__title';
    heading.textContent = text.title;

    const body = document.createElement('p');
    body.className = 'boot-recovery__body';
    body.textContent = text.body;

    const actions = document.createElement('div');
    actions.className = 'boot-recovery__actions';
    actions.append(
      createActionButton(text.reload, true, (btn) => {
        btn.disabled = true;
        void reloadWithWaitingWorker(appScope);
      }),
      createActionButton(text.refreshCache, false, (btn) => {
        btn.disabled = true;
        void refreshAppCacheAndReload(appScope);
      }),
    );

    card.append(heading, body, actions);
    main.append(card);
    host.append(main);
    return true;
  }

  function canInstallBootGuard() {
    if (typeof window.addEventListener !== 'function') return false;
    if (typeof window.setTimeout !== 'function') return false;
    return typeof document.getElementById === 'function';
  }

  function installBootRecoveryGuard(appScope) {
    if (!canInstallBootGuard()) return;

    let settled = false;
    let recoveryPending = false;
    let watchdogTimer = 0;
    let errorTimer = 0;
    let observer = null;

    const stopTimersAndListeners = () => {
      window.clearTimeout?.(watchdogTimer);
      window.clearTimeout?.(errorTimer);
      watchdogTimer = 0;
      errorTimer = 0;
      window.removeEventListener?.('error', onEarlyError);
      window.removeEventListener?.('unhandledrejection', onEarlyError);
    };

    const dismissAndCleanup = () => {
      if (settled) return;
      settled = true;
      stopTimersAndListeners();
      observer?.disconnect();
      observer = null;
      removeBootRecovery();
    };

    const attachRootObserver = () => {
      if (settled || observer) return;
      if (typeof MutationObserver === 'undefined') return;
      if (isAppMounted()) {
        dismissAndCleanup();
        return;
      }
      const root = document.getElementById('root');
      if (!root) return;
      observer = new MutationObserver(() => {
        if (isAppMounted()) dismissAndCleanup();
      });
      observer.observe(root, { childList: true });
    };

    const showIfStillBlank = () => {
      if (settled || isAppMounted()) {
        dismissAndCleanup();
        return;
      }
      attachRootObserver();
      if (!document.body) {
        recoveryPending = true;
        return;
      }
      renderBootRecovery(appScope);
      stopTimersAndListeners();
    };

    const onEarlyError = () => {
      if (settled || errorTimer) return;
      errorTimer = window.setTimeout(showIfStillBlank, ERROR_GRACE_MS);
    };

    const onDomReady = () => {
      attachRootObserver();
      if (recoveryPending) showIfStillBlank();
    };

    window.addEventListener('error', onEarlyError);
    window.addEventListener('unhandledrejection', onEarlyError);
    watchdogTimer = window.setTimeout(showIfStillBlank, BOOT_TIMEOUT_MS);

    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', onDomReady, { once: true });
    } else {
      onDomReady();
    }
  }

  const APP_SCOPE = resolveAppScope();
  applySavedAppearance();
  applyResolvedLanguage();
  installBootRecoveryGuard(APP_SCOPE);
})();
