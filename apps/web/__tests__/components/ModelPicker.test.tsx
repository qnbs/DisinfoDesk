import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import i18n from '@/i18n/init';
import en from '@/locales/en/settings.json';
import settingsReducer, { addLog } from '@/store/slices/settingsSlice';

const { listAvailableModels } = vi.hoisted(() => ({ listAvailableModels: vi.fn() }));
vi.mock('@/services/aiProviderService', () => ({ listAvailableModels }));
import { DEFAULT_SETTINGS } from '@/config/system';
import { updateExecutionSettings } from '@/services/hybrid/executionAccess';
import { ModelPicker } from '@/components/settings/ModelPicker';

const look = { icon: null, color: '', border: '', bg: '' };
const discover = () => fireEvent.click(screen.getByRole('button', { name: en.neural.discoverModels }));
const open = (selected = 'claude-sonnet-5-6') => {
  const onSelect = vi.fn();
  const store = configureStore({ reducer: { settings: settingsReducer } });
  store.dispatch(addLog({ message: 'unrelated', type: 'info' }));
  render(<Provider store={store}><ModelPicker provider="anthropic" selected={selected} look={look} onSelect={onSelect} /></Provider>);
  return onSelect;
};

beforeEach(async () => {
  cleanup();
  listAvailableModels.mockReset().mockResolvedValue(null);
  await i18n.changeLanguage('en');
});

describe('ModelPicker', () => {
  it('marks the model that is really called, also for a retired setting', () => {
    open('claude-opus-4-20250514');
    expect(screen.getByRole('button', { pressed: true }).textContent).toContain('Claude Opus 5.6');
  });

  it('states price and date', () => {
    open();
    expect(screen.getByRole('button', { name: /Sonnet 5\.6/ }).textContent).toContain('$2 input, $10 output per million tokens (as of 2026-12-22)');
  });

  it('claims nothing about availability while it is not known', async () => {
    open();
    await waitFor(() => expect(screen.getByRole('button', { name: en.neural.discoverModels })).toBeEnabled());
    expect(screen.queryByText(en.neural.notAvailable)).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
    // Nobody asked, so the missing list is not reported as a problem.
    expect(screen.queryByText(en.neural.discoveryUnavailable)).toBeNull();
    discover();
    expect(await screen.findByText(en.neural.discoveryUnavailable)).toBeInTheDocument();
  });

  it('marks models that the key does not offer, and offers the others', async () => {
    listAvailableModels.mockResolvedValue([{ id: 'claude-sonnet-5-6' }, { id: 'claude-future-9', label: 'Claude Future 9' }]);
    const onSelect = open();
    expect(await screen.findByRole('option', { name: 'Claude Future 9 (claude-future-9)' })).toBeInTheDocument();
    expect(listAvailableModels).toHaveBeenCalledOnce();
    fireEvent.change(await screen.findByRole('combobox'), { target: { value: 'claude-future-9' } });
    expect(onSelect).toHaveBeenCalledWith('claude-future-9');
    expect(screen.getAllByText(en.neural.notAvailable)).toHaveLength(4);
  });

  it('does not let the user choose a model that the key does not offer', async () => {
    listAvailableModels.mockResolvedValue([{ id: 'claude-sonnet-5-6' }]);
    const onSelect = open();
    await waitFor(() => expect(screen.getAllByText(en.neural.notAvailable)).toHaveLength(4));
    fireEvent.click(screen.getByRole('button', { name: /Opus 5\.6/ }));
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Sonnet 5\.6/ }));
    expect(onSelect).toHaveBeenCalledWith('claude-sonnet-5-6');
  });

  it('forgets the models of another endpoint and queries a local server only after an explicit request', async () => {
    const store = configureStore({ reducer: { settings: settingsReducer } });
    const picker = (ollamaEndpoint: string) => (
      <Provider store={store}>
        <ModelPicker provider="ollama" selected="llama3.2" look={look} ollamaEndpoint={ollamaEndpoint} onSelect={vi.fn()} />
      </Provider>
    );
    listAvailableModels.mockResolvedValue([{ id: 'llama3.2' }, { id: 'only-on-a' }]);
    const { rerender } = render(picker('http://a'));
    discover();
    expect(await screen.findByRole('option', { name: 'only-on-a' })).toBeTruthy();

    listAvailableModels.mockResolvedValue([{ id: 'only-on-b' }]);
    for (const endpoint of ['http://', 'http://b', 'http://b:1']) rerender(picker(endpoint));
    expect(screen.queryByRole('option', { name: 'only-on-a' })).toBeNull();
    expect(listAvailableModels).toHaveBeenCalledOnce();
    discover();
    expect(await screen.findByRole('option', { name: 'only-on-b' })).toBeTruthy();
    expect(listAvailableModels.mock.calls.map(([, endpoint]) => endpoint)).toEqual(['http://a', 'http://b:1']);
  });

  it('asks no provider while the mode forbids it', () => {
    const store = configureStore({ reducer: { settings: settingsReducer } });
    render(<Provider store={store}><ModelPicker provider="anthropic" selected="" look={look} hybridExecutionMode="heuristics-only" onSelect={vi.fn()} /></Provider>);
    expect(listAvailableModels).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: en.neural.discoverModels })).toBeNull();
  });

  it('does not blame the provider when a changed setting ends the request', async () => {
    let answer: (models: null) => void = () => {};
    listAvailableModels.mockResolvedValueOnce(null).mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    open();
    await waitFor(() => expect(screen.getByRole('button', { name: en.neural.discoverModels })).toBeEnabled());
    discover();
    updateExecutionSettings({ ...DEFAULT_SETTINGS, aiTemperature: 0.123 });
    answer(null);
    await waitFor(() => expect(screen.getByRole('button', { name: en.neural.discoverModels })).toBeEnabled());
    expect(screen.queryByText(en.neural.discoveryUnavailable)).toBeNull();
  });
});
