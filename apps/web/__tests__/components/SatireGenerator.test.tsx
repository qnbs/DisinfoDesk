/** The Generator runs from keyboard and touch, says what it waits for, shows failures, keeps its format (#371, #373). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import i18n from '@/i18n/init';
import { SatireGenerator } from '@/components/SatireGenerator';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { ToastProvider } from '@/contexts/ToastContext';
import en from '@/locales/en/satire.json';
import satireReducer from '@/store/slices/satireSlice';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import uiReducer from '@/store/slices/uiSlice';

const generate = vi.hoisted(() => vi.fn());
const saveSatire = vi.hoisted(() => vi.fn());
vi.mock('@/services/aiOrchestrationService', () => ({ generateSatireRouted: generate, aiConfigFromSettings: () => ({ provider: 'gemini' }) }));
vi.mock('@/services/dbService', () => ({ dbService: { saveSatire } }));

function show() {
  const store = configureStore({ reducer: { settings: settingsReducer, satire: satireReducer, ui: uiReducer } });
  store.dispatch(setLanguage('en'));
  render(
    <Provider store={store}>
      <LanguageProvider>
        <ToastProvider>
          <MemoryRouter><SatireGenerator /></MemoryRouter>
        </ToastProvider>
      </LanguageProvider>
    </Provider>,
  );
  return store;
}
const fabricate = () => screen.getByRole('button', { name: en.ui.initiateFabrication });
const format = (name: string) => screen.getByRole('button', { name });

beforeEach(async () => {
  await i18n.changeLanguage('en');
  generate.mockReset();
  saveSatire.mockReset().mockResolvedValue(undefined);
});
afterEach(cleanup);

describe('Generator', () => {
  it('runs without any pointer movement, once at a time, and names the provider it waits for', async () => {
    let answer: (value: { title: string; content: string }) => void = () => undefined;
    generate.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    show();
    expect(fabricate()).toBeEnabled();
    fireEvent.click(fabricate());
    expect(await screen.findByText(/Waiting for the answer of Google Gemini/)).toBeInTheDocument();
    expect(fabricate()).toBeDisabled();
    fireEvent.click(fabricate());
    expect(generate).toHaveBeenCalledTimes(1);
    await act(async () => answer({ title: 'Cats Run The Cloud', content: 'A leaked memo.' }));
    expect(await screen.findByText(en.ui.fabricationComplete)).toBeInTheDocument();
  });

  it('shows a failure with its reason and a way to try again', async () => {
    generate.mockRejectedValueOnce(new Error('MISSING_GEMINI_API_KEY'));
    show();
    fireEvent.click(fabricate());
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(en.ui.failed);
    expect(alert).toHaveTextContent('MISSING_GEMINI_API_KEY');
    generate.mockResolvedValueOnce({ title: 'Second Try', content: 'Body' });
    fireEvent.click(screen.getByRole('button', { name: en.ui.retry }));
    expect(await screen.findByText(en.ui.fabricationComplete)).toBeInTheDocument();
  });

  it('previews the chosen artifact with the chosen subject before anything is fabricated', () => {
    show();
    expect(screen.getByText('TOP SECRET')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.subjects.SOCKS) }));
    fireEvent.click(format(en.formats.article));
    expect(screen.getByText('The Daily Truth')).toBeInTheDocument();
    expect(screen.getAllByText(en.subjects.SOCKS).length).toBeGreaterThan(1);
    fireEvent.click(format(en.formats.forum));
    expect(screen.getByText(`> ${en.subjects.SOCKS}`)).toBeInTheDocument();
    expect(screen.queryByText('The Daily Truth')).toBeNull();
  });

  it('reads out the fabrication order: exactly the four choices of the deck', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(en.archetypes.BIO.label) }));
    fireEvent.click(format(en.formats.forum));
    const order = screen.getByText(en.ui.workOrder).parentElement as HTMLElement;
    const rows = within(order).getAllByRole('definition').map((value) => value.textContent);
    expect(rows).toEqual([en.subjects.CATS, en.archetypes.BIO.label, '75%', en.formats.forum]);
  });

  it('shows every subject and marks the chosen one for assistive technology', () => {
    show();
    for (const id of Object.keys(en.subjects)) expect(screen.getByRole('button', { name: new RegExp(en.subjects[id as keyof typeof en.subjects]) })).toBeVisible();
    expect(screen.getByRole('button', { name: new RegExp(en.subjects.CATS) })).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps the artifact of the generation when another format is selected, and saves that format', async () => {
    generate.mockResolvedValue({ title: 'Socks Are Watching', content: 'Body' });
    show();
    expect(format(en.formats.leak)).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(fabricate());
    await screen.findByText(en.ui.fabricationComplete);
    fireEvent.click(format(en.formats.article));
    expect(format(en.formats.article)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('THE DAILY TRUTH')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: en.saveVault }));
    expect(await screen.findByText(en.ui.saved)).toBeInTheDocument();
    expect(saveSatire).toHaveBeenCalledWith(expect.objectContaining({ params: expect.objectContaining({ format: 'LEAK' }) }));
  });
});
