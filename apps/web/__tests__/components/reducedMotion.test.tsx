/** Reduced motion reaches effects driven by JavaScript, not only CSS (#302, review of #349). */
import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScrambleText } from '@/components/ui/ScrambleText';
import settingsReducer, { updateSetting } from '@/store/slices/settingsSlice';

function renderScramble(appSetting: boolean, onComplete = vi.fn()) {
  const store = configureStore({ reducer: { settings: settingsReducer } });
  store.dispatch(updateSetting({ key: 'reducedMotion', value: appSetting }));
  render(<Provider store={store}><ScrambleText text="SKULL" onComplete={onComplete} /></Provider>);
  return onComplete;
}

const systemPrefers = (reduce: boolean) =>
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
    matches: reduce && query.includes('reduce'), media: query, onchange: null,
    addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
  }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the Generator scramble effect', () => {
  it('shows the text at once and completes, when the app setting asks for reduced motion', () => {
    systemPrefers(false);
    const onComplete = renderScramble(true);
    expect(screen.getByText('SKULL')).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('does the same when the system asks for reduced motion', () => {
    systemPrefers(true);
    const onComplete = renderScramble(false);
    expect(screen.getByText('SKULL')).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('shows the text unchanged while inactive, as the vault uses it', () => {
    systemPrefers(false);
    const store = configureStore({ reducer: { settings: settingsReducer } });
    const onComplete = vi.fn();
    render(<Provider store={store}><ScrambleText text="SHARD" active={false} startEmpty={false} onComplete={onComplete} /></Provider>);
    expect(screen.getByText('SHARD')).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('reveals the text over time otherwise', () => {
    vi.useFakeTimers();
    systemPrefers(false);
    const onComplete = renderScramble(false);
    expect(screen.queryByText('SKULL')).toBeNull();
    act(() => void vi.advanceTimersByTime(200));
    expect(screen.getByText('SKULL')).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalled();
  });
});
