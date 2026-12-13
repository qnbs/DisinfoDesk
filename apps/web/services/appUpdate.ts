/**
 * The service worker: makes the app available offline, and offers new versions instead of applying
 * them. Reloading costs unsaved input, so only the reader decides when it happens (D-7).
 */

/** `available`: installed and waiting. `active`: another tab has applied it, this one still runs the old version. */
export type UpdateState = 'none' | 'available' | 'active';

const UPDATE_CHECK_INTERVAL_MS = 15 * 60 * 1000;

export class AppUpdate {
  private state: UpdateState = 'none';
  private registration: ServiceWorkerRegistration | null = null;
  private accepted = false;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly container: ServiceWorkerContainer | undefined,
    private readonly reload: () => void = () => window.location.reload(),
  ) {}

  readonly getState = (): UpdateState => this.state;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  /** Without a service worker the app works online, so a failure is not an error. */
  async start(url: string, scope: string): Promise<void> {
    if (!this.container) return;
    this.followControl(this.container);
    try {
      this.registration = await this.container.register(url, { scope });
    } catch {
      return;
    }
    this.followVersions(this.registration);
    this.searchWhenShown(this.registration);
  }

  readonly apply = (): void => {
    const waiting = this.registration?.waiting;
    if (this.state === 'active' || !waiting) return this.reload();
    this.accepted = true;
    waiting.postMessage({ type: 'SKIP_WAITING' });
  };

  /** Once another tab has applied a version, this one has to be reloaded, whatever waits. */
  private offer() {
    if (this.state !== 'active') this.set('available');
  }

  private set(state: UpdateState) {
    this.state = state;
    for (const listener of this.listeners) listener();
  }

  private followControl(container: ServiceWorkerContainer) {
    // The first version takes control of a page that was loaded without one. That is no update.
    let controlled = container.controller !== null;
    container.addEventListener('controllerchange', () => {
      if (controlled) this.onNewController();
      controlled = true;
    });
  }

  private onNewController() {
    if (!this.accepted) return this.set('active');
    this.accepted = false;
    this.reload();
  }

  private followVersions(registration: ServiceWorkerRegistration) {
    const offer = () => {
      if (registration.waiting && this.container?.controller) this.offer();
    };
    const follow = (worker: ServiceWorker | null) => worker?.addEventListener('statechange', offer);
    registration.addEventListener('updatefound', () => follow(registration.installing));
    follow(registration.installing);
    offer();
  }

  /** Browsers search when a page is loaded, which an installed app rarely does (#210). */
  private searchWhenShown(registration: ServiceWorkerRegistration) {
    let last = Date.now();
    const checkNow = () => {
      if (Date.now() - last < UPDATE_CHECK_INTERVAL_MS) return;
      last = Date.now();
      registration.update().catch(() => undefined);
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkNow();
    });
    window.addEventListener('online', checkNow);
  }
}

export const appUpdate = new AppUpdate(navigator.serviceWorker);

/** The desktop app ships its files, and the development server must not be cached. */
export function startServiceWorker({ PROD, MODE, BASE_URL } = import.meta.env): void {
  if (PROD && MODE !== 'desktop') void appUpdate.start(`${BASE_URL}sw.js`, BASE_URL);
}
