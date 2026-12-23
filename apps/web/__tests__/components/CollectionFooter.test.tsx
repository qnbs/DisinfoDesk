import { createRef } from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { CollectionFooter } from '@/components/ui/CollectionFooter';
import settingsReducer, { updateSetting } from '@/store/slices/settingsSlice';

function makeStore(reducedMotion = false) {
  const store = configureStore({
    reducer: { settings: settingsReducer },
  });
  store.dispatch(updateSetting({ key: 'reducedMotion', value: reducedMotion }));
  return store;
}

function setupScrollShell() {
  const main = document.createElement('main');
  main.id = 'main-content';
  main.tabIndex = -1;
  const container = document.createElement('div');
  container.id = 'route-scroll-container';
  let scrollTopValue = 0;
  Object.defineProperty(container, 'scrollTop', {
    configurable: true,
    get: () => scrollTopValue,
    set: (val: number) => { scrollTopValue = val; },
  });
  Object.defineProperty(container, 'clientHeight', { configurable: true, value: 600 });
  Object.defineProperty(container, 'scrollHeight', { configurable: true, value: 1800 });
  const scrollToSpy = vi.fn((options?: ScrollToOptions) => {
    scrollTopValue = options?.top ?? 0;
  });
  Object.defineProperty(container, 'scrollTo', { configurable: true, value: scrollToSpy });
  main.appendChild(container);
  document.body.appendChild(main);
  return { main, container, scrollToSpy, setScrollTop: (val: number) => { scrollTopValue = val; } };
}

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('CollectionFooter continuous browsing (#472)', () => {
  it('auto-loads the next batch on user wheel scroll near the bottom without requiring a click', async () => {
    await i18n.changeLanguage('en');
    let now = 500;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const { container, setScrollTop } = setupScrollShell();
    const onLoadMore = vi.fn();

    render(
      <Provider store={makeStore()}>
        <CollectionFooter
          loadedCount={12}
          totalCount={36}
          hasMore={true}
          loadMoreLabel="Load Additional Records"
          onLoadMore={onLoadMore}
        />
      </Provider>,
      { container },
    );

    expect(screen.getByText('Showing 12 of 36')).toBeInTheDocument();

    // Scroll without user scroll intent (even at early performance.now() === 500) does NOT flee
    setScrollTop(1100);
    fireEvent.scroll(container);
    expect(onLoadMore).not.toHaveBeenCalled();

    // User wheel intent near the bottom automatically advances one batch
    fireEvent.wheel(container, { deltaY: 120 });
    now += 16;
    setScrollTop(1150);
    fireEvent.scroll(container);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('keeps explicit Load More stable when focused by keyboard users and executes on click', async () => {
    await i18n.changeLanguage('en');
    const now = 2000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const { container, setScrollTop } = setupScrollShell();
    const onLoadMore = vi.fn();

    render(
      <Provider store={makeStore()}>
        <CollectionFooter
          loadedCount={12}
          totalCount={36}
          hasMore={true}
          loadMoreLabel="Load Additional Records"
          onLoadMore={onLoadMore}
        />
      </Provider>,
      { container },
    );

    const button = screen.getByRole('button', { name: 'Load Additional Records' });
    button.focus();
    fireEvent.wheel(container, { deltaY: 120 });
    setScrollTop(1150);
    fireEvent.scroll(container);
    expect(onLoadMore).not.toHaveBeenCalled();

    fireEvent.click(button);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('loads one batch only when Load More is pressed right after scrolling', async () => {
    await i18n.changeLanguage('en');
    vi.spyOn(performance, 'now').mockReturnValue(2000);
    const { container, setScrollTop } = setupScrollShell();
    const onLoadMore = vi.fn();
    render(
      <Provider store={makeStore()}>
        <CollectionFooter loadedCount={12} totalCount={36} hasMore loadMoreLabel="Load Additional Records" onLoadMore={onLoadMore} />
      </Provider>,
      { container },
    );

    fireEvent.wheel(container, { deltaY: 120 });
    // A drag whose end the browser never reported.
    fireEvent.pointerDown(container);
    const button = screen.getByRole('button', { name: 'Load Additional Records' });
    fireEvent.pointerDown(button);
    // The browser reports the scrolling before the press has moved the focus to the button.
    setScrollTop(1150);
    fireEvent.scroll(container);
    expect(onLoadMore).not.toHaveBeenCalled();
    fireEvent.pointerUp(button);
    fireEvent.click(button);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('invalidates auto-load intent before Back to top scrolls so smooth scrolling cannot append another batch', async () => {
    await i18n.changeLanguage('en');
    let now = 3000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const { container, setScrollTop } = setupScrollShell();
    const onLoadMore = vi.fn();

    render(
      <Provider store={makeStore(false)}>
        <CollectionFooter
          loadedCount={24}
          totalCount={36}
          hasMore={true}
          loadMoreLabel="Load Additional Records"
          onLoadMore={onLoadMore}
        />
      </Provider>,
      { container },
    );

    const backToTop = screen.getByRole('button', { name: 'Back to top' });
    fireEvent.pointerDown(container);
    fireEvent.click(backToTop);
    now += 16;
    setScrollTop(1150);
    fireEvent.scroll(container);
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it('renders end-of-catalog status and reduced-motion-aware Back to top once past the first batch', async () => {
    await i18n.changeLanguage('en');
    const { container, main, scrollToSpy, setScrollTop } = setupScrollShell();
    setScrollTop(900);

    render(
      <Provider store={makeStore(true)}>
        <CollectionFooter
          loadedCount={24}
          totalCount={24}
          hasMore={false}
          loadMoreLabel="Load Additional Records"
          onLoadMore={vi.fn()}
        />
      </Provider>,
      { container },
    );

    expect(screen.getByRole('status')).toHaveTextContent('End of catalog · All 24 entries loaded');
    expect(screen.queryByRole('button', { name: 'Load Additional Records' })).not.toBeInTheDocument();

    const backToTop = screen.getByRole('button', { name: 'Back to top' });
    fireEvent.click(backToTop);
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(main).toHaveFocus();
  });

  it('supports a custom scrollContainerRef for nested collection panes (The Vault #472)', async () => {
    await i18n.changeLanguage('en');
    let now = 4000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const pane = document.createElement('div');
    pane.tabIndex = -1;
    let scrollTopValue = 0;
    Object.defineProperty(pane, 'scrollTop', {
      configurable: true,
      get: () => scrollTopValue,
      set: (val: number) => { scrollTopValue = val; },
    });
    Object.defineProperty(pane, 'clientHeight', { configurable: true, value: 400 });
    Object.defineProperty(pane, 'scrollHeight', { configurable: true, value: 1400 });
    const scrollToSpy = vi.fn((options?: ScrollToOptions) => {
      scrollTopValue = options?.top ?? 0;
    });
    Object.defineProperty(pane, 'scrollTo', { configurable: true, value: scrollToSpy });
    document.body.appendChild(pane);

    const paneRef = createRef<HTMLDivElement>();
    (paneRef as { current: HTMLDivElement | null }).current = pane;
    const onLoadMore = vi.fn();

    render(
      <Provider store={makeStore(true)}>
        <CollectionFooter
          loadedCount={24}
          totalCount={36}
          hasMore={true}
          loadMoreLabel="Load More Records"
          onLoadMore={onLoadMore}
          scrollContainerRef={paneRef}
        />
      </Provider>,
      { container: pane },
    );

    fireEvent.wheel(pane, { deltaY: 120 });
    now += 16;
    scrollTopValue = 950;
    fireEvent.scroll(pane);
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Back to top' }));
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(pane).toHaveFocus();
  });

  it('falls back to #route-scroll-container when a custom scrollContainerRef does not overflow', async () => {
    await i18n.changeLanguage('en');
    let now = 5000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const { main, container: routeContainer, scrollToSpy: routeScrollTo, setScrollTop } = setupScrollShell();

    const nonScrollingPane = document.createElement('div');
    nonScrollingPane.tabIndex = -1;
    Object.defineProperty(nonScrollingPane, 'clientHeight', { configurable: true, value: 900 });
    Object.defineProperty(nonScrollingPane, 'scrollHeight', { configurable: true, value: 900 });
    const paneScrollTo = vi.fn();
    Object.defineProperty(nonScrollingPane, 'scrollTo', { configurable: true, value: paneScrollTo });
    routeContainer.appendChild(nonScrollingPane);

    const paneRef = createRef<HTMLDivElement>();
    (paneRef as { current: HTMLDivElement | null }).current = nonScrollingPane;
    const onLoadMore = vi.fn();

    render(
      <Provider store={makeStore(true)}>
        <CollectionFooter
          loadedCount={24}
          totalCount={36}
          hasMore={true}
          loadMoreLabel="Load More Records"
          onLoadMore={onLoadMore}
          scrollContainerRef={paneRef}
        />
      </Provider>,
      { container: nonScrollingPane },
    );

    fireEvent.wheel(routeContainer, { deltaY: 120 });
    now += 16;
    setScrollTop(1150);
    fireEvent.scroll(routeContainer);
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Back to top' }));
    expect(routeScrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(paneScrollTo).not.toHaveBeenCalled();
    expect(main).toHaveFocus();
  });
});
