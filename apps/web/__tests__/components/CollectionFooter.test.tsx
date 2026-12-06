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

    // Scroll without user scroll intent (e.g., synthetic scrollIntoView) does NOT flee
    setScrollTop(1100);
    fireEvent.scroll(container);
    expect(onLoadMore).not.toHaveBeenCalled();

    // User wheel intent near the bottom automatically advances one batch
    fireEvent.wheel(container, { deltaY: 120 });
    setScrollTop(1150);
    fireEvent.scroll(container);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('keeps explicit Load More stable when focused by keyboard users and executes on click', async () => {
    await i18n.changeLanguage('en');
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
});
