import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import i18n from '@/i18n/init';
import en from '@/locales/en/settings.json';
import settingsReducer, { addLog } from '@/store/slices/settingsSlice';

const { listAvailableModels } = vi.hoisted(() => ({ listAvailableModels: vi.fn() }));
vi.mock('@/services/aiProviderService', () => ({ listAvailableModels }));
import { ModelPicker } from '@/components/settings/ModelPicker';

const look = { icon: null, color: '', border: '', bg: '' };
const open = (selected = 'claude-sonnet-5-5') => {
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
    expect(screen.getByRole('button', { pressed: true }).textContent).toContain('Claude Opus 5.5');
  });

  it('states price and date', () => {
    open();
    expect(screen.getByText(/\$2 input, \$10 output per million tokens \(as of 2026-12-01\)/)).toBeTruthy();
  });

  it('claims nothing about availability while it is not known', async () => {
    open();
    await Promise.resolve();
    expect(screen.queryByText(en.neural.notAvailable)).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('marks models that the key does not offer, and offers the others', async () => {
    listAvailableModels.mockResolvedValue(['claude-sonnet-5-5', 'claude-future-9']);
    const onSelect = open();
    fireEvent.change(await screen.findByRole('combobox'), { target: { value: 'claude-future-9' } });
    expect(onSelect).toHaveBeenCalledWith('claude-future-9');
    expect(screen.getAllByText(en.neural.notAvailable)).toHaveLength(2);
  });
});
