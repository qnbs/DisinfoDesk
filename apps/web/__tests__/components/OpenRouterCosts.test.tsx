import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n/init';
import { OpenRouterCosts } from '@/components/settings/OpenRouterCosts';
import { OPENROUTER_PAUSE_KEY } from '@/config/storageNames';
import { LanguageProvider } from '@/contexts/LanguageContext';
import en from '@/locales/en/settings.json';
import { loadKeyLimits, openRouterPrice } from '@/services/aiProviderService';
import { addCost, readBudget } from '@/services/openRouter/budget';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';

vi.mock('@/services/aiProviderService', () => ({ loadKeyLimits: vi.fn(), openRouterPrice: vi.fn() }));

const texts = en.openRouter.costs;
const price = vi.mocked(openRouterPrice);
const limits = vi.mocked(loadKeyLimits);

async function show() {
  const store = configureStore({ reducer: { settings: settingsReducer } });
  store.dispatch(setLanguage('en'));
  render(<Provider store={store}><LanguageProvider><OpenRouterCosts selected="example/paid" /></LanguageProvider></Provider>);
  await screen.findByRole('region', { name: texts.title });
}
const setLimitTo = (value: string) => {
  fireEvent.change(screen.getByLabelText(texts.limit), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: texts.saveLimit }));
};

beforeEach(() => {
  localStorage.clear();
  price.mockReset().mockReturnValue({ input: 1, output: 10 });
  limits.mockReset();
});
afterEach(cleanup);

describe('the costs of OpenRouter', () => {
  it.each([
    [{ input: 1, output: 10 }, /about \$0\.023 \(calculated with 3,000 tokens of input and 2,000/],
    [{ input: 0, output: 0 }, texts.free],
    [null, texts.unknownPrice],
  ])('estimates a long answer at %j', async (known, expected) => {
    price.mockReturnValue(known);
    await show();
    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it('shows the sum and what is missing from it, and stores and removes a limit', async () => {
    addCost(2.5);
    addCost(null);
    await show();
    expect(screen.getByText('This month in this browser: $2.50')).toBeInTheDocument();
    expect(screen.getByText(/The price of 1 answer is not known/)).toBeInTheDocument();
    expect(screen.queryByText(texts.reached)).toBeNull();
    setLimitTo('2.5');
    expect(readBudget().limitUsd).toBe(2.5);
    expect(screen.getByText(texts.reached)).toBeInTheDocument();
    setLimitTo('');
    expect(readBudget().limitUsd).toBeNull();
    expect(screen.getByText(texts.limitRemoved)).toBeInTheDocument();
    expect(screen.queryByText(texts.reached)).toBeNull();
  });

  it('asks for the limits of the key only on request and tells an unlimited key from a missing answer', async () => {
    limits.mockResolvedValueOnce({ remainingUsd: null, freeRequestsLeft: 40 }).mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('PROVIDER_KEY_REJECTED'));
    await show();
    expect(limits).not.toHaveBeenCalled();
    const check = screen.getByRole('button', { name: texts.checkKey });
    fireEvent.click(check);
    expect(await screen.findByText(texts.keyNoLimit)).toBeInTheDocument();
    expect(screen.getByText('Requests to free models left today: 40')).toBeInTheDocument();
    fireEvent.click(check);
    expect(await screen.findByText(texts.keyNothing)).toBeInTheDocument();
    fireEvent.click(check);
    expect(await screen.findByText(/did not accept your API key/)).toBeInTheDocument();
  });

  it('refuses a limit that is no amount and says that nothing was changed', async () => {
    await show();
    setLimitTo('-5');
    fireEvent.submit(screen.getByLabelText(texts.limit).closest('form')!);
    expect(screen.getByText(texts.limitInvalid)).toBeInTheDocument();
    expect(readBudget().limitUsd).toBeNull();
  });

  describe('while the card stays open', () => {
    const NOW = Date.parse('2026-12-31T23:59:30Z');
    const later = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
    beforeEach(() => { vi.useFakeTimers({ now: NOW, toFake: ['Date', 'setInterval', 'clearInterval'] }); });
    afterEach(() => { vi.useRealTimers(); });

    it('shows a pause, which can be ended', async () => {
      localStorage.setItem(OPENROUTER_PAUSE_KEY, String(NOW + 60_000));
      await show();
      expect(screen.getByText(/The app therefore waits until/)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: texts.endPause }));
      expect(screen.getByText(texts.pauseEnded)).toBeInTheDocument();
      expect(screen.queryByText(/The app therefore waits until/)).toBeNull();
      expect(localStorage.getItem(OPENROUTER_PAUSE_KEY)).toBeNull();
    });

    it('follows the end of a pause, new costs, a loaded price and a new month', async () => {
      localStorage.setItem(OPENROUTER_PAUSE_KEY, String(NOW + 10_000));
      price.mockReturnValue(null);
      await show();
      addCost(1.5);
      price.mockReturnValue({ input: 0, output: 0 });
      later(2000);
      expect(screen.getByText('This month in this browser: $1.50')).toBeInTheDocument();
      expect(screen.getByText(texts.free)).toBeInTheDocument();
      later(10_000);
      expect(screen.queryByRole('button', { name: texts.endPause })).toBeNull();
      later(30_000);
      expect(screen.getByText('This month in this browser: $0.00')).toBeInTheDocument();
    });
  });
});
