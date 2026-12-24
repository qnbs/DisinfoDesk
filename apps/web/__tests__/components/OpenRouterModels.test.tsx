import type { ReactElement } from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render as renderPlain, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { OpenRouterModels } from '@/components/settings/OpenRouterModels';
import { OPENROUTER_CATALOG_KEY, OPENROUTER_PAUSE_KEY } from '@/config/storageNames';
import { loadOpenRouterCatalog } from '@/services/aiProviderService';
import { configurationNetworkAllowed, executionMode } from '@/services/hybrid/executionAccess';
import { pausedUntil } from '@/services/openRouter/limits';
import type { CatalogModel } from '@/services/openRouter/catalog';
import settings from '@/store/slices/settingsSlice';

vi.mock('@/services/aiProviderService', () => ({ loadOpenRouterCatalog: vi.fn() }));

vi.mock('@/services/hybrid/executionAccess', async (original) => ({
  ...(await original<typeof import('@/services/hybrid/executionAccess')>()), configurationNetworkAllowed: vi.fn(), executionMode: vi.fn(),
}));

const model = (id: string, changes: Partial<CatalogModel> = {}): CatalogModel =>
  ({ id, name: `Name ${id}`, context: 128_000, input: 1, output: 4, free: false, structured: true, ...changes });
const MODELS = [model('z-ai/glm-5.3:free', { free: true, input: 0, output: 0 }), model('a/paid'), model('b/plain', { structured: false })];
const catalog = (models = MODELS) => ({ loadedAt: Date.now(), models });
const render = (element: ReactElement) => renderPlain(<Provider store={configureStore({ reducer: { settings } })}>{element}</Provider>);
const load = vi.mocked(loadOpenRouterCatalog);

function open(selected = '') {
  const onSelect = vi.fn();
  render(<OpenRouterModels selected={selected} onSelect={onSelect} />);
  fireEvent.click(screen.getByRole('button', { name: 'Choose a model' }));
  return onSelect;
}
const listed = () => within(screen.getByRole('dialog')).getAllByRole('listitem').map((item) => item.textContent);

beforeEach(async () => {
  await i18n.changeLanguage('en');
  // jsdom does not implement modal dialogs.
  HTMLDialogElement.prototype.showModal = function showModal() { this.open = true; };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
  localStorage.clear();
  vi.mocked(configurationNetworkAllowed).mockReturnValue(true);
  load.mockReset().mockResolvedValue(catalog());
});
afterEach(() => localStorage.clear());

describe('choosing a model of OpenRouter', () => {
  it('requests nothing until the list is wanted', async () => {
    render(<OpenRouterModels selected="" onSelect={vi.fn()} />);
    expect(screen.getByText('z-ai/glm-5.3:free')).toBeInTheDocument();
    expect(load).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Choose a model' }));
    expect(await screen.findByText('3 models')).toBeInTheDocument();
    expect(load).toHaveBeenCalledOnce();
  });

  it('uses a stored list that is recent enough', () => {
    localStorage.setItem(OPENROUTER_CATALOG_KEY, JSON.stringify(catalog()));
    open();
    expect(listed()).toHaveLength(3);
    expect(load).not.toHaveBeenCalled();
  });

  it('leaves the search field alone, so that no keyboard opens on a phone', async () => {
    open();
    await screen.findByText('3 models');
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('filters, names what is missing, and closes after the choice', async () => {
    const onSelect = open();
    await screen.findByText('3 models');
    expect(listed()[2]).toContain('no fixed format');
    fireEvent.change(screen.getByRole('combobox', { name: 'Price' }), { target: { value: '0' } });
    expect(listed()).toEqual([expect.stringContaining('free')]);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'nothing' } });
    expect(screen.getByRole('status')).toHaveTextContent('No model matches');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /z-ai/ }));
    expect(onSelect).toHaveBeenCalledWith('z-ai/glm-5.3:free');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('says when the list cannot be loaded and keeps an old one', async () => {
    localStorage.setItem(OPENROUTER_CATALOG_KEY, JSON.stringify({ ...catalog(), loadedAt: 1 }));
    load.mockRejectedValue(new Error('offline'));
    open();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('could not be loaded'));
    expect(listed()).toHaveLength(3);
  });

  it('names the mode that blocks the request and leads to it', async () => {
    vi.mocked(configurationNetworkAllowed).mockReturnValue(false);
    vi.mocked(executionMode).mockReturnValue('local-only');
    load.mockRejectedValue(new Error('AI_POLICY_UNAVAILABLE'));
    render(<><h2 id="execution-mode" tabIndex={-1}>Mode</h2><OpenRouterModels selected="" onSelect={vi.fn()} /></>);
    fireEvent.click(screen.getByRole('button', { name: 'Choose a model' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('the mode "Local Only" does not allow requests');
    expect(screen.getByRole('status')).not.toHaveTextContent('could not be loaded');
    fireEvent.click(screen.getByRole('button', { name: 'Go to the mode' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Mode' })).toHaveFocus();
  });

  it('ends a pause with another model, not with the same one', () => {
    localStorage.setItem(OPENROUTER_CATALOG_KEY, JSON.stringify(catalog()));
    localStorage.setItem(OPENROUTER_PAUSE_KEY, String(Date.now() + 60_000));
    open();
    fireEvent.click(screen.getByRole('button', { name: /z-ai/ }));
    expect(pausedUntil()).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Choose a model' }));
    fireEvent.click(screen.getByRole('button', { name: /a\/paid/ }));
    expect(pausedUntil()).toBeNull();
  });

  it('says when the chosen model is no longer listed, and does not replace it', () => {
    localStorage.setItem(OPENROUTER_CATALOG_KEY, JSON.stringify(catalog()));
    const onSelect = vi.fn();
    render(<OpenRouterModels selected="gone/model" onSelect={onSelect} />);
    expect(screen.getByText(/not in the current list/)).toBeInTheDocument();
    expect(onSelect).not.toHaveBeenCalled();
  });
});
