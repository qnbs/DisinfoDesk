import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { DebunkChat } from '@/components/DebunkChat';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { ToastProvider } from '@/contexts/ToastContext';
import settingsReducer, { setLanguage, updateSetting } from '@/store/slices/settingsSlice';
import uiReducer from '@/store/slices/uiSlice';
import enChat from '@/locales/en/chat.json';
import deChat from '@/locales/de/chat.json';
import { streamRoutedChat } from '@/services/chatRoutingService';

vi.mock('@/store/store', () => ({ persistor: { pause: vi.fn(), persist: vi.fn() } }));

vi.mock('@/services/chatRoutingService', () => ({
  streamRoutedChat: vi.fn(),
  resetChatSessionsForProvider: vi.fn(),
}));

vi.mock('@/services/geminiService', () => ({
  connectLiveSession: vi.fn(),
  base64ToUint8Array: vi.fn(() => new Uint8Array()),
}));

vi.mock('@/services/dbService', () => ({
  dbService: {
    saveChat: vi.fn().mockResolvedValue(undefined),
    onClearedElsewhere: vi.fn(),
    setAutoCleanup: vi.fn(),
  },
}));

vi.mock('@/services/pdfExportService', () => ({
  exportChatPDF: vi.fn().mockResolvedValue(undefined),
}));

const renderChat = async (language: 'en' | 'de', aiProvider: 'gemini' | 'ollama' = 'gemini') => {
  await i18n.changeLanguage(language);
  const store = configureStore({ reducer: { ui: uiReducer, settings: settingsReducer } });
  store.dispatch(setLanguage(language));
  store.dispatch(updateSetting({ key: 'aiProvider', value: aiProvider }));
  store.dispatch(updateSetting({ key: 'reducedMotion', value: true }));
  const utils = render(
    <Provider store={store}>
      <MemoryRouter>
        <SettingsProvider>
          <LanguageProvider>
            <ToastProvider>
              <DebunkChat />
            </ToastProvider>
          </LanguageProvider>
        </SettingsProvider>
      </MemoryRouter>
    </Provider>,
  );
  return { store, ...utils };
};

beforeEach(() => {
  vi.clearAllMocks();
  Element.prototype.scrollTo = vi.fn();
});

afterEach(cleanup);

describe('DebunkChat (#378)', () => {
  it('disables PDF, Save, and Reset when empty, displays active provider badge, and provides accessible labels and starters', async () => {
    await renderChat('en', 'ollama');

    expect(screen.getByRole('button', { name: 'PDF' })).toBeDisabled();
    expect(screen.getByRole('button', { name: enChat.save })).toBeDisabled();
    expect(screen.getByRole('button', { name: enChat.reset })).toBeDisabled();

    expect(screen.getByText('Ollama')).toBeInTheDocument();
    expect(screen.getByText(enChat.localProvider)).toBeInTheDocument();
    expect(screen.getByRole('log', { name: enChat.messageLog })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: enChat.voice })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: enChat.send })).toBeDisabled();
    expect(screen.getByRole('button', { name: enChat.starters.fallacy.label })).toBeInTheDocument();
  });

  it('aborts an in-flight stream via the Stop button and cleanly exits loading state', async () => {
    let capturedSignal: AbortSignal | undefined;
    let releaseStream: (() => void) | undefined;

    vi.mocked(streamRoutedChat).mockImplementation(async function* (
      _history,
      _prompt,
      _lang,
      _cfg,
      _ctx,
      signal,
    ) {
      capturedSignal = signal;
      yield 'Partial forensic note';
      await new Promise<void>((resolve) => {
        releaseStream = resolve;
        signal?.addEventListener('abort', () => resolve(), { once: true });
      });
    });

    await renderChat('en', 'gemini');
    fireEvent.click(screen.getByRole('button', { name: enChat.starters.verify.label }));

    const stopBtn = await screen.findByRole('button', { name: enChat.stop });
    await waitFor(() => expect(screen.getByText(/Partial forensic note/)).toBeInTheDocument());

    fireEvent.click(stopBtn);
    releaseStream?.();

    expect(capturedSignal?.aborted).toBe(true);
    await waitFor(() => expect(screen.getByRole('button', { name: enChat.send })).toBeInTheDocument());
    expect(screen.getByRole('button', { name: enChat.copyAnswer })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: enChat.save })).toBeEnabled();
  });

  it('sends localized German quick-action prompts after a completed reply and copies answers', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    vi.mocked(streamRoutedChat).mockImplementation(async function* () {
      yield 'Sachliche Einordnung mit Quellenhinweis.';
    });

    await renderChat('de', 'gemini');
    fireEvent.click(screen.getByRole('button', { name: deChat.starters.fallacy.label }));

    await waitFor(() =>
      expect(screen.getByText('Sachliche Einordnung mit Quellenhinweis.')).toBeInTheDocument(),
    );

    const copyBtn = screen.getByRole('button', { name: deChat.copyAnswer });
    fireEvent.click(copyBtn);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('Sachliche Einordnung mit Quellenhinweis.'));

    const fallacyChip = screen.getByRole('button', { name: deChat.quickActions.fallacies });
    fireEvent.click(fallacyChip);
    await waitFor(() =>
      expect(streamRoutedChat).toHaveBeenLastCalledWith(
        expect.any(Array),
        deChat.quickActions.fallaciesPrompt,
        'de',
        expect.objectContaining({ provider: 'gemini' }),
        undefined,
        expect.any(AbortSignal),
      ),
    );
  });
});
