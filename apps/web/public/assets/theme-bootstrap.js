/* global window, document, navigator, MutationObserver */
/* Apply the saved preference before the stylesheet renders and guard against silent blank-root boot failures (#516). */
(() => {
  const APPEARANCE_KEY = 'disinfodesk:appearance-preference';
  const VALID_PREFERENCES = new Set(['dark', 'light', 'system']);
  const BOOT_TIMEOUT_MS = 10000;
  const ERROR_GRACE_MS = 350;

  function readAppearancePreference() {
    try {
      const stored = window.localStorage.getItem(APPEARANCE_KEY);
      return stored && VALID_PREFERENCES.has(stored) ? stored : 'dark';
    } catch {
      return 'dark';
    }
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

  function copyForRecovery() {
    const lang = (document.documentElement.lang || navigator.language || 'de').toLowerCase();
    if (lang.startsWith('en')) {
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

  async function refreshAppCacheAndReload() {
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((reg) => reg.unregister()));
      }
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((key) => window.caches.delete(key)));
      }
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

  function canRenderRecovery(root) {
    if (!root) return false;
    if (root.dataset.bootRecovery === 'true') return false;
    return root.childElementCount === 0;
  }

  function renderBootRecovery(root) {
    if (!canRenderRecovery(root)) return;
    root.dataset.bootRecovery = 'true';
    const text = copyForRecovery();

    const main = document.createElement('main');
    main.className = 'boot-recovery';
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
      createActionButton(text.reload, true, () => window.location.reload()),
      createActionButton(text.refreshCache, false, (btn) => {
        btn.disabled = true;
        void refreshAppCacheAndReload();
      }),
    );

    card.append(heading, body, actions);
    main.append(card);
    root.append(main);
  }

  function isAppMounted(root) {
    if (!root) return false;
    return root.childElementCount > 0 && root.dataset.bootRecovery !== 'true';
  }

  function installBootRecoveryGuard() {
    let settled = false;
    let earlyErrorSeen = false;
    let watchdogTimer = 0;
    let errorTimer = 0;
    let observer = null;

    const cleanup = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(watchdogTimer);
      window.clearTimeout(errorTimer);
      observer?.disconnect();
      window.removeEventListener('error', onEarlyError);
      window.removeEventListener('unhandledrejection', onEarlyError);
    };

    const showIfStillBlank = () => {
      const root = document.getElementById('root');
      if (settled || isAppMounted(root)) {
        cleanup();
        return;
      }
      renderBootRecovery(root);
      cleanup();
    };

    const scheduleErrorCheck = () => {
      if (!errorTimer) errorTimer = window.setTimeout(showIfStillBlank, ERROR_GRACE_MS);
    };

    const onEarlyError = () => {
      if (settled) return;
      earlyErrorSeen = true;
      if (document.readyState !== 'loading') scheduleErrorCheck();
    };

    // Listen immediately before <script type="module"> parses/links (module SyntaxErrors fire pre-DOMContentLoaded).
    window.addEventListener('error', onEarlyError);
    window.addEventListener('unhandledrejection', onEarlyError);

    const attachDom = () => {
      const root = document.getElementById('root');
      if (isAppMounted(root)) {
        cleanup();
        return;
      }
      if (root && typeof MutationObserver !== 'undefined') {
        observer = new MutationObserver(() => {
          if (isAppMounted(root)) cleanup();
        });
        observer.observe(root, { childList: true });
      }
      if (earlyErrorSeen) scheduleErrorCheck();
      watchdogTimer = window.setTimeout(showIfStillBlank, BOOT_TIMEOUT_MS);
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', attachDom, { once: true });
    } else {
      attachDom();
    }
  }

  applySavedAppearance();
  installBootRecoveryGuard();
})();
