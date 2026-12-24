import { configureStore } from '@reduxjs/toolkit';
import { cleanup, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it } from 'vitest';
import i18n from '@/i18n/init';
import { UnavailableNote } from '@/components/ui/UnavailableNote';
import settings, { updateSetting } from '@/store/slices/settingsSlice';
import type { AIProvider } from '@/types';

function show(provider: AIProvider, task: 'analyzeMedia' | 'generateImage', heuristicsOnly = false) {
  const store = configureStore({ reducer: { settings } });
  store.dispatch(updateSetting({ key: 'aiProvider', value: provider }));
  if (heuristicsOnly) store.dispatch(updateSetting({ key: 'hybridExecutionMode', value: 'heuristics-only' }));
  render(<Provider store={store}><MemoryRouter><UnavailableNote task={task} /></MemoryRouter></Provider>);
}

beforeEach(async () => { await i18n.changeLanguage('en'); });
afterEach(cleanup);

it('names every provider that could do it', () => {
  show('xai', 'analyzeMedia');
  expect(screen.getByText(/does not work with xAI Grok, so far only with Google Gemini or OpenRouter\./)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Change the provider' })).toHaveAttribute('href', '/settings');
  cleanup();
  show('openrouter', 'generateImage');
  expect(screen.getByText(/does not work with OpenRouter, so far only with Google Gemini\./)).toBeInTheDocument();
});

it('does not blame the provider if the mode forbids it', () => {
  show('xai', 'analyzeMedia', true);
  expect(screen.getByText('This operation is unavailable with the current AI settings.')).toBeInTheDocument();
  expect(screen.queryByRole('link')).toBeNull();
});
