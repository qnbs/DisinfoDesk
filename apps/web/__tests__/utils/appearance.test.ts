import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyAppearance, resolveAppearance } from '@/utils/appearance';

const bootstrap = readFileSync(resolve(__dirname, '../../public/assets/theme-bootstrap.js'), 'utf8');

describe('appearance preference', () => {
  beforeEach(() => {
    document.documentElement.dataset.appearance = 'dark';
    document.head.innerHTML = '<meta name="theme-color" content="#020617">';
  });

  it('resolves fixed choices and follows the operating-system preference only for System', () => {
    expect(resolveAppearance('dark', false)).toBe('dark');
    expect(resolveAppearance('light', true)).toBe('light');
    expect(resolveAppearance('system', true)).toBe('dark');
    expect(resolveAppearance('system', false)).toBe('light');
  });

  it('applies document appearance and browser chrome color together', () => {
    expect(applyAppearance('light', true)).toBe('light');
    expect(document.documentElement.dataset.appearance).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute('content', '#f5f7fb');
  });

  it('sets the cached choice before the app starts and defaults safely when storage is unavailable', () => {
    const runBootstrap = (preference: string | null, systemPrefersDark: boolean) => {
      const meta = { content: '#020617' };
      const documentRoot = { dataset: {} as Record<string, string> };
      runInNewContext(bootstrap, {
        document: { documentElement: documentRoot, querySelector: () => meta },
        window: {
          localStorage: { getItem: vi.fn(() => preference) },
          matchMedia: vi.fn(() => ({ matches: systemPrefersDark })),
        },
      });
      return { appearance: documentRoot.dataset.appearance, themeColor: meta.content };
    };

    expect(runBootstrap('light', true)).toEqual({ appearance: 'light', themeColor: '#f5f7fb' });
    expect(runBootstrap('system', false)).toEqual({ appearance: 'light', themeColor: '#f5f7fb' });
    expect(runBootstrap(null, true)).toEqual({ appearance: 'dark', themeColor: '#020617' });
  });

  it('keeps startup safe if local storage is blocked', () => {
    const meta = { content: '#020617' };
    const documentRoot = { dataset: {} as Record<string, string> };
    runInNewContext(bootstrap, {
      document: { documentElement: documentRoot, querySelector: () => meta },
      window: {
        get localStorage() { throw new Error('storage blocked'); },
        matchMedia: () => ({ matches: false }),
      },
    });
    expect(documentRoot.dataset.appearance).toBe('dark');
  });
});

describe('boot recovery guard (#516)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.documentElement.lang = 'de';
    document.documentElement.dataset.appearance = 'dark';
    document.head.innerHTML = '<meta name="theme-color" content="#020617">';
    document.body.innerHTML = '<div id="root"></div>';
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function runBootstrapInDom(options: {
    scriptSrc?: string;
    browserLang?: string;
    readyState?: DocumentReadyState;
    registrations?: Array<{ scope: string; unregister: ReturnType<typeof vi.fn> }>;
    cacheNames?: string[];
  } = {}) {
    const deleteCache = vi.fn(async () => true);
    const reload = vi.fn();
    const listeners = new Map<string, Set<EventListener>>();
    const docListeners = new Map<string, Set<EventListener>>();
    const cacheList = options.cacheNames ?? [];
    const regs = options.registrations ?? [];

    const docProxy = new Proxy(document, {
      get(target, prop) {
        if (prop === 'currentScript') return options.scriptSrc ? { src: options.scriptSrc } : null;
        if (prop === 'readyState') return options.readyState ?? 'loading';
        if (prop === 'addEventListener') {
          return (type: string, fn: EventListener) => {
            if (!docListeners.has(type)) docListeners.set(type, new Set());
            docListeners.get(type)?.add(fn);
          };
        }
        const value = Reflect.get(target, prop, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
      set(target, prop, value) {
        return Reflect.set(target, prop, value, target);
      },
    });

    const winMock = {
      localStorage,
      matchMedia: () => ({ matches: true }),
      location: { href: 'https://qnbs.github.io/DisinfoDesk/', reload },
      caches: {
        keys: vi.fn(async () => cacheList),
        delete: deleteCache,
      },
      setTimeout: (fn: () => void, ms: number) => globalThis.setTimeout(fn, ms),
      clearTimeout: (id: number) => globalThis.clearTimeout(id),
      addEventListener: (type: string, fn: EventListener) => {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)?.add(fn);
      },
      removeEventListener: (type: string, fn: EventListener) => {
        listeners.get(type)?.delete(fn);
      },
    };

    const navMock = {
      language: options.browserLang ?? 'de-DE',
      languages: [options.browserLang ?? 'de-DE'],
      serviceWorker: {
        getRegistrations: vi.fn(async () => regs),
      },
    };

    runInNewContext(bootstrap, {
      document: docProxy,
      window: winMock,
      navigator: navMock,
      MutationObserver,
      URL,
    });

    return { deleteCache, reload, listeners, docListeners };
  }

  it('starts the watchdog before DOMContentLoaded and auto-dismisses when a slow startup mounts later', async () => {
    runBootstrapInDom({
      scriptSrc: 'https://qnbs.github.io/DisinfoDesk/assets/theme-bootstrap.js',
      readyState: 'loading',
    });

    // Even with DOMContentLoaded never firing (stalled ES module), the 10s watchdog surfaces recovery.
    vi.advanceTimersByTime(10000);
    const recovery = document.querySelector('[data-boot-recovery="true"]');
    expect(recovery).not.toBeNull();
    expect(document.getElementById('root')?.childElementCount).toBe(0);

    // When a legitimate slow startup finishes mounting into #root, recovery automatically disappears.
    const appShell = document.createElement('div');
    appShell.textContent = 'Mounted';
    document.getElementById('root')?.append(appShell);
    await Promise.resolve();
    expect(document.querySelector('[data-boot-recovery="true"]')).toBeNull();
  });

  it('resolves pre-mount language, document lang/title, and recovery copy with canonical English fallback (#225)', () => {
    // Case 1: English browser syncs lang="en", English title, and English recovery copy
    document.documentElement.lang = 'de';
    document.title = 'DisinfoDesk: Das Lexikon';
    runBootstrapInDom({ browserLang: 'en-US', readyState: 'complete' });
    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('DisinfoDesk: The Encyclopedia');
    vi.advanceTimersByTime(10000);
    expect(document.querySelector('.boot-recovery__title')?.textContent).toBe('DisinfoDesk could not finish loading');

    // Case 2: German browser with persisted English preference
    document.body.innerHTML = '<div id="root"></div>';
    localStorage.setItem('disinfodesk:language-preference', 'en');
    runBootstrapInDom({ browserLang: 'de-DE', readyState: 'complete' });
    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('DisinfoDesk: The Encyclopedia');
    vi.advanceTimersByTime(10000);
    expect(document.querySelector('.boot-recovery__title')?.textContent).toBe('DisinfoDesk could not finish loading');

    // Case 3: English browser with explicit persisted German preference
    document.body.innerHTML = '<div id="root"></div>';
    localStorage.setItem('disinfodesk:language-preference', 'de');
    runBootstrapInDom({ browserLang: 'en-US', readyState: 'complete' });
    expect(document.documentElement.lang).toBe('de');
    expect(document.title).toBe('DisinfoDesk: Das Lexikon');
    vi.advanceTimersByTime(10000);
    expect(document.querySelector('.boot-recovery__title')?.textContent).toContain('konnte nicht vollständig geladen werden');

    // Case 4: German browser without explicit preference resolves to German
    document.body.innerHTML = '<div id="root"></div>';
    localStorage.clear();
    runBootstrapInDom({ browserLang: 'de-DE', readyState: 'complete' });
    expect(document.documentElement.lang).toBe('de');
    expect(document.title).toBe('DisinfoDesk: Das Lexikon');
    vi.advanceTimersByTime(10000);
    expect(document.querySelector('.boot-recovery__title')?.textContent).toContain('konnte nicht vollständig geladen werden');

    // Case 5: Unsupported browser locale (fr-FR) falls back canonically to English
    document.body.innerHTML = '<div id="root"></div>';
    localStorage.clear();
    runBootstrapInDom({ browserLang: 'fr-FR', readyState: 'complete' });
    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('DisinfoDesk: The Encyclopedia');
    vi.advanceTimersByTime(10000);
    expect(document.querySelector('.boot-recovery__title')?.textContent).toBe('DisinfoDesk could not finish loading');
  });

  it('strictly scopes SW unregistration and Cache Storage deletion to DisinfoDesk on shared origins', async () => {
    const ownWorker = { scope: 'https://qnbs.github.io/DisinfoDesk/', unregister: vi.fn(async () => true) };
    const siblingWorker = { scope: 'https://qnbs.github.io/OtherApp/', unregister: vi.fn(async () => true) };
    const rootWorker = { scope: 'https://qnbs.github.io/', unregister: vi.fn(async () => true) };

    const { deleteCache, reload } = runBootstrapInDom({
      scriptSrc: 'https://qnbs.github.io/DisinfoDesk/assets/theme-bootstrap.js',
      browserLang: 'en-US',
      readyState: 'complete',
      registrations: [ownWorker, siblingWorker, rootWorker],
      cacheNames: [
        'disinfodesk-images',
        'workbox-precache-v2-https://qnbs.github.io/DisinfoDesk/',
        'other-app-cache',
        'workbox-precache-v2-https://qnbs.github.io/OtherApp/',
        'workbox-precache-v2-https://qnbs.github.io/',
      ],
    });

    vi.advanceTimersByTime(10000);
    vi.useRealTimers();
    const cacheButton = document.querySelectorAll<HTMLButtonElement>('.boot-recovery__btn')[1];
    expect(cacheButton).toBeDefined();
    cacheButton.click();

    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(ownWorker.unregister).toHaveBeenCalledTimes(1);
    expect(siblingWorker.unregister).not.toHaveBeenCalled();
    expect(rootWorker.unregister).not.toHaveBeenCalled();
    expect(deleteCache).toHaveBeenCalledTimes(2);
    expect(deleteCache).toHaveBeenCalledWith('disinfodesk-images');
    expect(deleteCache).toHaveBeenCalledWith('workbox-precache-v2-https://qnbs.github.io/DisinfoDesk/');
  });

  function runReloadRecoveryScenario(registration: Record<string, unknown>) {
    document.body.innerHTML = '<div id="root"></div>';
    const swListeners = new Map<string, Set<() => void>>();
    const reload = vi.fn();

    const docProxy = new Proxy(document, {
      get(target, prop) {
        if (prop === 'currentScript') return { src: 'https://qnbs.github.io/DisinfoDesk/assets/theme-bootstrap.js' };
        if (prop === 'readyState') return 'complete';
        const value = Reflect.get(target, prop, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
      set(target, prop, value) {
        return Reflect.set(target, prop, value, target);
      },
    });

    runInNewContext(bootstrap, {
      document: docProxy,
      window: {
        localStorage,
        matchMedia: () => ({ matches: true }),
        location: { href: 'https://qnbs.github.io/DisinfoDesk/', reload },
        setTimeout: (fn: () => void, ms: number) => globalThis.setTimeout(fn, ms),
        clearTimeout: (id: number) => globalThis.clearTimeout(id),
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      },
      navigator: {
        language: 'en-US',
        languages: ['en-US'],
        serviceWorker: {
          getRegistrations: vi.fn(async () => [registration]),
          addEventListener: (type: string, fn: () => void) => {
            const set = swListeners.get(type) ?? new Set();
            set.add(fn);
            swListeners.set(type, set);
          },
        },
      },
      MutationObserver,
      URL,
    });

    vi.advanceTimersByTime(10000);
    document.querySelectorAll<HTMLButtonElement>('.boot-recovery__btn')[0].click();
    return { reload, swListeners };
  }

  function createInstallingUpdateReg() {
    const stateListeners: Array<() => void> = [];
    const updateFoundListeners: Array<() => void> = [];
    const worker = {
      state: 'installing',
      postMessage: vi.fn(),
      addEventListener: (_type: string, fn: () => void) => stateListeners.push(fn),
      removeEventListener: vi.fn(),
    };
    const registration: Record<string, unknown> = {
      scope: 'https://qnbs.github.io/DisinfoDesk/',
      waiting: null,
      installing: null,
      addEventListener: (type: string, fn: () => void) => {
        if (type === 'updatefound') updateFoundListeners.push(fn);
      },
      removeEventListener: vi.fn(),
      update: vi.fn(async () => {
        registration.installing = worker;
        for (const fn of updateFoundListeners) fn();
      }),
    };
    return { registration, worker, emitState: () => stateListeners.forEach((fn) => fn()) };
  }

  it('activates an existing waiting DisinfoDesk SW and reloads once on controllerchange (#210, #518)', async () => {
    const waitingPost = vi.fn();
    const scenario = runReloadRecoveryScenario({
      scope: 'https://qnbs.github.io/DisinfoDesk/',
      waiting: { postMessage: waitingPost },
    });
    await vi.advanceTimersByTimeAsync(10);
    expect(waitingPost).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    for (const fn of scenario.swListeners.get('controllerchange') ?? []) fn();
    vi.advanceTimersByTime(5000);
    expect(scenario.reload).toHaveBeenCalledTimes(1);
  });

  it('waits for delayed replacement SW installation before sending SKIP_WAITING (#210, #518)', async () => {
    const { registration, worker, emitState } = createInstallingUpdateReg();
    const scenario = runReloadRecoveryScenario(registration);
    await vi.advanceTimersByTimeAsync(100);
    expect(scenario.reload).not.toHaveBeenCalled();

    worker.state = 'installed';
    registration.waiting = worker;
    emitState();
    expect(worker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    for (const fn of scenario.swListeners.get('controllerchange') ?? []) fn();
    vi.advanceTimersByTime(5000);
    expect(scenario.reload).toHaveBeenCalledTimes(1);
  });

  it('falls back to a single reload when a replacement SW install becomes redundant (#210, #518)', async () => {
    const { registration, worker, emitState } = createInstallingUpdateReg();
    const scenario = runReloadRecoveryScenario(registration);
    await vi.advanceTimersByTimeAsync(50);

    worker.state = 'redundant';
    emitState();
    vi.advanceTimersByTime(5000);
    expect(worker.postMessage).not.toHaveBeenCalled();
    expect(scenario.reload).toHaveBeenCalledTimes(1);
  });

  it('enforces a single-shot reload deadline when reg.update() stalls (#210, #518)', async () => {
    const scenario = runReloadRecoveryScenario({
      scope: 'https://qnbs.github.io/DisinfoDesk/',
      waiting: null,
      installing: null,
      update: vi.fn(() => new Promise(() => undefined)),
    });
    await vi.advanceTimersByTimeAsync(2600);
    expect(scenario.reload).toHaveBeenCalledTimes(1);
  });
});
