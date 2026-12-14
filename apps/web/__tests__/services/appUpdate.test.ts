/** A new version becomes active only when somebody agrees (D-7, #210). */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppUpdate } from '@/services/appUpdate';

class Worker extends EventTarget {
  state = 'installing';
  postMessage = vi.fn();
  become(state: string) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}

class Registration extends EventTarget {
  installing: Worker | null = null;
  waiting: Worker | null = null;
  update = vi.fn(async () => undefined);
  find(worker: Worker) {
    this.installing = worker;
    this.dispatchEvent(new Event('updatefound'));
  }
  install(worker: Worker) {
    this.installing = null;
    this.waiting = worker;
    worker.become('installed');
  }
}

class Container extends EventTarget {
  controller: unknown = {};
  registration = new Registration();
  register = vi.fn(async () => this.registration);
  takeOver() {
    this.controller = {};
    this.dispatchEvent(new Event('controllerchange'));
  }
}

const reload = vi.fn();
let container: Container;
let update: AppUpdate;
const start = () => update.start('/base/sw.js', '/base/');
/** A version that has been found and installed, and waits. */
const offerVersion = () => {
  const worker = new Worker();
  container.registration.find(worker);
  container.registration.install(worker);
  return worker;
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
  container = new Container();
  update = new AppUpdate(container as unknown as ServiceWorkerContainer, reload);
});

describe('installation', () => {
  it('registers for the base of the app only', async () => {
    await start();
    expect(container.register).toHaveBeenCalledWith('/base/sw.js', { scope: '/base/' });
  });

  it('offers and reloads nothing the first time', async () => {
    container.controller = null;
    await start();
    const first = offerVersion();
    container.registration.waiting = null;
    container.takeOver();
    expect(update.getState()).toBe('none');
    expect(first.postMessage).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('recognizes the update after the first installation', async () => {
    container.controller = null;
    await start();
    container.takeOver();
    container.takeOver();
    expect(update.getState()).toBe('active');
  });

  it('leaves the app alone if the registration fails', async () => {
    container.register.mockRejectedValueOnce(new Error('refused'));
    await expect(start()).resolves.toBeUndefined();
    expect(update.getState()).toBe('none');
  });
});

describe('a new version', () => {
  it('is offered and not applied', async () => {
    await start();
    const worker = offerVersion();
    expect(update.getState()).toBe('available');
    expect(worker.postMessage).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('is offered if it was already waiting, or being installed, when the app started', async () => {
    container.registration.waiting = new Worker();
    await start();
    expect(update.getState()).toBe('available');

    container = new Container();
    update = new AppUpdate(container as unknown as ServiceWorkerContainer, reload);
    const worker = new Worker();
    container.registration.installing = worker;
    await start();
    expect(update.getState()).toBe('none');
    container.registration.install(worker);
    expect(update.getState()).toBe('available');
  });

  it('is not offered before it is complete, or if its installation fails', async () => {
    await start();
    const worker = new Worker();
    container.registration.find(worker);
    expect(update.getState()).toBe('none');
    worker.become('redundant');
    expect(update.getState()).toBe('none');
  });

  it('is applied on request: first activated, and only then loaded', async () => {
    await start();
    const worker = offerVersion();
    update.apply();
    expect(worker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    expect(reload).not.toHaveBeenCalled();
    container.takeOver();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('is loaded once, also if the control changes again', async () => {
    await start();
    offerVersion();
    update.apply();
    container.takeOver();
    container.takeOver();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('that another tab has applied does not reload this one, which can contain unsaved input', async () => {
    await start();
    offerVersion();
    container.takeOver();
    expect(reload).not.toHaveBeenCalled();
    expect(update.getState()).toBe('active');
    update.apply();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('does not hide that another tab has applied one when the next one arrives', async () => {
    await start();
    offerVersion();
    container.takeOver();
    offerVersion();
    expect(update.getState()).toBe('active');
  });

  it('can be loaded if it is no longer waiting', async () => {
    await start();
    offerVersion();
    container.registration.waiting = null;
    update.apply();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('informs subscribers, and no longer those that have left', async () => {
    const [stays, leaves] = [vi.fn(), vi.fn()];
    update.subscribe(stays);
    update.subscribe(leaves)();
    await start();
    offerVersion();
    expect(stays).toHaveBeenCalledOnce();
    expect(leaves).not.toHaveBeenCalled();
  });
});

describe('search for versions', () => {
  const show = (visibilityState: string) => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(visibilityState as DocumentVisibilityState);
    document.dispatchEvent(new Event('visibilitychange'));
  };

  it('happens when the app is shown again or returns online, throttled to 15 minutes (#210)', async () => {
    vi.useFakeTimers();
    await start();
    const { update: search } = container.registration;
    show('visible');
    expect(search).not.toHaveBeenCalled();
    vi.advanceTimersByTime(16 * 60 * 1000);
    show('hidden');
    expect(search).not.toHaveBeenCalled();
    show('visible');
    show('visible');
    expect(search).toHaveBeenCalledOnce();

    vi.advanceTimersByTime(16 * 60 * 1000);
    window.dispatchEvent(new Event('online'));
    expect(search).toHaveBeenCalledTimes(2);
  });

  it('survives being offline', async () => {
    vi.useFakeTimers();
    await start();
    const unhandled = vi.fn();
    process.once('unhandledRejection', unhandled);
    // A mock would handle the rejection itself, because it records its results.
    Object.assign(container.registration, { update: () => Promise.reject(new Error('offline')) });
    vi.advanceTimersByTime(16 * 60 * 1000);
    show('visible');
    vi.useRealTimers();
    await new Promise((resolve) => setTimeout(resolve, 20));
    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
    expect(update.getState()).toBe('none');
  });
});
