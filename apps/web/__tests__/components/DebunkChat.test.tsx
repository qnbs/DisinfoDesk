import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
import enSettings from '@/locales/en/settings.json';
import deSettings from '@/locales/de/settings.json';
import { streamRoutedChat } from '@/services/chatRoutingService';
import { connectLiveSession } from '@/services/geminiService';
import { DEFAULT_SETTINGS } from '@/constants';
import { updateExecutionSettings } from '@/services/hybrid/executionAccess';
import { dbService } from '@/services/dbService';
import { secureApiKeyService } from '@/services/secureApiKeyService';

vi.mock('@/store/store', () => ({ persistor: { pause: vi.fn(), persist: vi.fn(), flush: vi.fn().mockResolvedValue(undefined) } }));

vi.mock('@/services/chatRoutingService', () => ({
  streamRoutedChat: vi.fn(),
  resetChatSessionsForProvider: vi.fn(),
  getChatErrorMessage: () => 'The provider declined.',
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

const renderChat = async (
  language: 'en' | 'de',
  aiProvider: 'gemini' | 'ollama' | 'chrome' = 'gemini',
  ollamaEndpoint?: string,
) => {
  await i18n.changeLanguage(language);
  const store = configureStore({ reducer: { ui: uiReducer, settings: settingsReducer } });
  store.dispatch(setLanguage(language));
  store.dispatch(updateSetting({ key: 'aiProvider', value: aiProvider }));
  if (ollamaEndpoint !== undefined) {
    store.dispatch(updateSetting({ key: 'ollamaEndpoint', value: ollamaEndpoint }));
  }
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
  vi.spyOn(secureApiKeyService, 'hasProviderKey').mockResolvedValue(true);
  Element.prototype.scrollTo = vi.fn();
});

afterEach(() => {
  cleanup();
  updateExecutionSettings(DEFAULT_SETTINGS);
  vi.unstubAllGlobals();
});

describe('DebunkChat (#378)', () => {
  it('disables PDF, Save, and Reset when empty, enables Reset on draft input, and classifies loopback vs remote Ollama honestly', async () => {
    await renderChat('en', 'ollama', 'http://localhost:11434');

    expect(screen.getByRole('button', { name: 'PDF' })).toBeDisabled();
    expect(screen.getByRole('button', { name: enChat.save })).toBeDisabled();
    expect(screen.getByRole('button', { name: enChat.reset })).toBeDisabled();

    expect(screen.getByText('Ollama')).toBeInTheDocument();
    expect(screen.getByText(enChat.loopbackProvider)).toBeInTheDocument();
    expect(screen.getByRole('log', { name: enChat.messageLog })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: enChat.voice })).toBeDisabled();
    expect(screen.getByRole('button', { name: enChat.send })).toBeDisabled();
    expect(screen.getByRole('button', { name: enChat.starters.fallacy.label })).toBeInTheDocument();

    // Typing a draft enables Reset even when no messages have been sent yet
    fireEvent.change(screen.getByPlaceholderText(enChat.placeholder), { target: { value: 'Draft claim' } });
    expect(screen.getByRole('button', { name: enChat.reset })).toBeEnabled();

    cleanup();
    await renderChat('en', 'ollama', 'https://ollama.example.com');
    expect(screen.getByText(enChat.remoteProvider)).toBeInTheDocument();
    expect(screen.queryByText(enChat.loopbackProvider)).toBeNull();
  });

  it.each([
    ['en', enChat, enSettings],
    ['de', deChat, deSettings],
  ] as const)('distinguishes configured provider, destination and deterministic chat in %s', async (language, chat, settingsText) => {
    const { store } = await renderChat(language, 'ollama', 'http://127.0.0.1:11434');
    expect(screen.getByText(chat.loopbackProvider)).toBeInTheDocument();
    expect(screen.getByText(settingsText.ollamaLocality.loopback, { exact: false })).not.toHaveAttribute('aria-hidden');
    act(() => store.dispatch(updateSetting({ key: 'hybridExecutionMode', value: 'local-only' })));
    expect(screen.getByText(chat.deterministicAssistant, { exact: false })).toBeInTheDocument();
    expect(screen.getByText(chat.loopbackProvider)).toBeInTheDocument();

    act(() => store.dispatch(updateSetting({ key: 'aiProvider', value: 'chrome' })));
    expect(screen.getByText(chat.browserProvider)).toBeInTheDocument();
    expect(screen.getByText(chat.browserProviderHint, { exact: false })).toBeInTheDocument();
    expect(screen.queryByText(chat.loopbackProvider)).not.toBeInTheDocument();
  });

  it.each([[undefined, enChat.liveEnded], ['PROVIDER_QUOTA', /^The quota of your API key/]])('says that the voice session has ended (cause: %s)', async (cause, text) => {
    const node = { connect: vi.fn(), disconnect: vi.fn(), onaudioprocess: null };
    vi.stubGlobal('AudioContext', undefined);
    vi.stubGlobal('webkitAudioContext', vi.fn(function () {
      return { state: 'running', close: vi.fn().mockResolvedValue(undefined), createMediaStreamSource: () => node, createScriptProcessor: () => node };
    }));
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [] }) } });
    vi.mocked(connectLiveSession).mockResolvedValueOnce({ sendRealtimeInput: vi.fn(), close: vi.fn() });
    await renderChat('en');
    fireEvent.click(screen.getByRole('button', { name: enChat.voice }));
    await waitFor(() => expect(node.connect).toHaveBeenCalled());
    act(() => vi.mocked(connectLiveSession).mock.lastCall![1](cause));
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it('uses the WebKit AudioContext fallback for playback and microphone capture', async () => {
    const stop = vi.fn();
    const getUserMedia = vi.fn().mockResolvedValue({ getTracks: () => [{ stop }] });
    const close = vi.fn().mockResolvedValue(undefined);
    const processor = { connect: vi.fn(), disconnect: vi.fn(), onaudioprocess: null };
    const source = { connect: vi.fn() };
    const AudioCtx = vi.fn(function AudioContextMock() {
      return {
        close, state: 'running',
        createMediaStreamSource: () => source,
        createScriptProcessor: () => processor,
      };
    });
    vi.stubGlobal('AudioContext', undefined);
    vi.stubGlobal('webkitAudioContext', AudioCtx);
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    vi.mocked(connectLiveSession).mockResolvedValueOnce({ sendRealtimeInput: vi.fn(), close: vi.fn() });
    const { unmount } = await renderChat('en');

    fireEvent.click(screen.getByRole('button', { name: enChat.voice }));
    await waitFor(() => expect(source.connect).toHaveBeenCalledWith(processor));
    expect(AudioCtx).toHaveBeenNthCalledWith(1, { sampleRate: 24000 });
    expect(AudioCtx).toHaveBeenNthCalledWith(2, { sampleRate: 16000 });
    expect(getUserMedia).toHaveBeenCalledOnce();
    expect(connectLiveSession).toHaveBeenCalledOnce();

    unmount();
    expect(stop).toHaveBeenCalledOnce();
    expect(processor.disconnect).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledTimes(2);
  });

  it('prevents microphone permission and Gemini Live in a restrictive mode', async () => {
    const getUserMedia = vi.fn();
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    const { store } = await renderChat('en');
    act(() => store.dispatch(updateSetting({ key: 'hybridExecutionMode', value: 'heuristics-only' })));
    const voice = screen.getByRole('button', { name: enChat.voice });
    expect(voice).toBeDisabled();
    expect(voice).toHaveAccessibleDescription(enChat.voiceUnavailable);
    fireEvent.click(voice);
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(connectLiveSession).not.toHaveBeenCalled();
  });

  it('stops a microphone stream that arrives after execution switches to local only', async () => {
    let provideStream!: (stream: unknown) => void;
    const getUserMedia = vi.fn(() => new Promise((resolve) => { provideStream = resolve; }));
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    await renderChat('en');
    fireEvent.click(screen.getByRole('button', { name: enChat.voice }));
    await waitFor(() => expect(getUserMedia).toHaveBeenCalledOnce());
    const stop = vi.fn();
    await act(async () => {
      updateExecutionSettings({ ...DEFAULT_SETTINGS, hybridExecutionMode: 'local-only' });
      provideStream({ getTracks: () => [{ stop }] });
    });
    expect(stop).toHaveBeenCalledOnce();
    expect(connectLiveSession).not.toHaveBeenCalled();
  });

  it('keeps roles aligned and removes partial provider output when settings cancel the stream', async () => {
    let release!: () => void;
    vi.mocked(streamRoutedChat).mockImplementationOnce(async function* () {
      yield 'Partial cloud output';
      await new Promise<void>((resolve) => { release = resolve; });
      yield 'Late cloud output';
    });
    vi.mocked(streamRoutedChat).mockImplementationOnce(async function* () { yield 'New response'; });
    const { store } = await renderChat('en');
    const send = (text: string) => {
      fireEvent.change(screen.getByPlaceholderText(enChat.placeholder), { target: { value: text } });
      fireEvent.click(screen.getByRole('button', { name: enChat.send }));
    };
    send('First question');
    await screen.findByText('Partial cloud output');
    await act(async () => {
      store.dispatch(updateSetting({ key: 'hybridExecutionMode', value: 'local-only' }));
      updateExecutionSettings({ ...DEFAULT_SETTINGS, hybridExecutionMode: 'local-only' });
      release();
    });
    expect(store.getState().ui.chat.messages).toMatchObject([
      { role: 'user', text: 'First question' }, { role: 'model', text: enChat.stoppedNote, isStreaming: false },
    ]);
    send('Second question');
    await screen.findByText('New response');
    expect(vi.mocked(streamRoutedChat).mock.lastCall?.[0]).toEqual([]);
  });

  it('aborts an in-flight stream via the Stop button, appends the stopped note to partial output, and cleanly exits loading state', async () => {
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
    expect(screen.getByText(/Partial forensic note/)).toHaveTextContent(enChat.stoppedNote);
    expect(screen.getByRole('button', { name: enChat.copyAnswer })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: enChat.save })).toBeEnabled();
  });

  const ask = (text: string) => {
    fireEvent.change(screen.getByPlaceholderText(enChat.placeholder), { target: { value: text } });
    fireEvent.click(screen.getByRole('button', { name: enChat.send }));
  };

  it('explains the missing key before a request, keeps the question and answers once by rules', async () => {
    vi.mocked(secureApiKeyService.hasProviderKey).mockResolvedValue(false);
    vi.mocked(streamRoutedChat).mockImplementation(async function* (_history, _message, _language, config) {
      config.onRules?.();
      yield '**Matched entries**';
    });
    const { store } = await renderChat('en');
    ask('Is it true?');
    expect(await screen.findByText('No AI provider is set up')).toBeInTheDocument();
    expect(streamRoutedChat).not.toHaveBeenCalled();
    expect(store.getState().ui.chat).toMatchObject({ messages: [], input: 'Is it true?' });

    fireEvent.click(screen.getByRole('button', { name: 'Continue without AI' }));
    expect((await screen.findByText('Matched entries')).tagName).toBe('STRONG');
    expect(vi.mocked(streamRoutedChat).mock.lastCall?.[3]).toMatchObject({ hybridExecutionMode: 'heuristics-only' });
    expect(store.getState().settings.config.hybridExecutionMode).toBe('selected-provider');
    expect(store.getState().ui.chat.messages).toMatchObject([{ role: 'user', timestamp: expect.any(Number) }, { role: 'model', origin: 'rules' }]);
    expect(screen.queryByText('DR_VERITAS_AI')).toBeNull();

    ask('And this?');
    expect(await screen.findByText('No AI provider is set up')).toBeInTheDocument();
    expect(streamRoutedChat).toHaveBeenCalledOnce();
  });

  it('sends nothing when the chat is cleared or left during the check for a key', async () => {
    const settle: ((hasKey: boolean) => void)[] = [];
    vi.mocked(secureApiKeyService.hasProviderKey).mockImplementation(() => new Promise((resolve) => { settle.push(resolve); }));
    await renderChat('en');
    ask('Is it true?');
    await waitFor(() => expect(settle).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: enChat.reset }));
    await act(async () => settle[0](true));
    expect(streamRoutedChat).not.toHaveBeenCalled();

    ask('And now?');
    await waitFor(() => expect(settle).toHaveLength(2));
    cleanup();
    await act(async () => settle[1](true));
    expect(streamRoutedChat).not.toHaveBeenCalled();
  });

  it('keeps what was typed during the check, and offers rules for a question but not for the voice mode', async () => {
    let settle: (hasKey: boolean) => void = () => undefined;
    vi.mocked(secureApiKeyService.hasProviderKey).mockImplementation(() => new Promise((resolve) => { settle = resolve; }));
    const { store } = await renderChat('en');
    ask('Is it');
    fireEvent.change(screen.getByPlaceholderText(enChat.placeholder), { target: { value: 'Is it true?' } });
    await act(async () => settle(false));
    expect(store.getState().ui.chat.input).toBe('Is it true?');
    expect(screen.getByRole('button', { name: 'Continue without AI' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: enChat.voice }));
    await act(async () => settle(false));
    expect(screen.getByText('No AI provider is set up')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continue without AI' })).toBeNull();
  });

  it('keeps a draft that was changed while a successful check was running', async () => {
    let settle: (hasKey: boolean) => void = () => undefined;
    vi.mocked(secureApiKeyService.hasProviderKey).mockImplementation(() => new Promise((resolve) => { settle = resolve; }));
    vi.mocked(streamRoutedChat).mockImplementation(async function* () { yield 'An answer.'; });
    const { store } = await renderChat('en');
    ask('First');
    fireEvent.change(screen.getByPlaceholderText(enChat.placeholder), { target: { value: 'Second' } });
    await act(async () => settle(true));
    await screen.findByText('An answer.');
    expect(vi.mocked(streamRoutedChat).mock.lastCall?.[1]).toBe('First');
    expect(store.getState().ui.chat.input).toBe('Second');

    ask('Third');
    await act(async () => settle(true));
    await waitFor(() => expect(store.getState().ui.chat.input).toBe(''));
  });

  it('names the rules as the author while their answer is still being written', async () => {
    let finish: () => void = () => undefined;
    vi.mocked(streamRoutedChat).mockImplementation(async function* (_history, _message, _language, config) {
      config.onRules?.();
      yield 'Matched entries';
      await new Promise<void>((resolve) => { finish = resolve; });
    });
    await renderChat('en');
    ask('Is it true?');
    await screen.findByText('DR_VERITAS_OFFLINE');
    expect(screen.queryByText('DR_VERITAS_AI')).toBeNull();
    await act(async () => finish());
    expect(screen.getByText('DR_VERITAS_OFFLINE')).toBeInTheDocument();
  });

  it('shows a failure as a message of the app, which is neither saved nor exported nor sent', async () => {
    vi.mocked(streamRoutedChat).mockImplementationOnce(async function* () { yield ''; throw new Error('PROVIDER_REFUSED'); });
    vi.mocked(streamRoutedChat).mockImplementation(async function* () { yield 'An answer.'; });
    const { store } = await renderChat('en');
    ask('First');
    await waitFor(() => expect(store.getState().ui.chat.messages[1]).toMatchObject({ origin: 'system', isStreaming: false }));
    expect(screen.getByText('SYSTEM')).toBeInTheDocument();
    expect(screen.getByText('The provider declined.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: enChat.copyAnswer })).toBeNull();
    expect(screen.getByRole('button', { name: enChat.save })).toBeDisabled();

    ask('Second');
    await screen.findByText('An answer.');
    expect(vi.mocked(streamRoutedChat).mock.lastCall?.[0]).toEqual([]);
    await waitFor(() => expect(screen.getByRole('button', { name: enChat.save })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: enChat.save }));
    await waitFor(() => expect(dbService.saveChat).toHaveBeenCalled());
    expect(vi.mocked(dbService.saveChat).mock.lastCall?.[0].messages.map(({ text }) => text)).toEqual(['First', 'Second', 'An answer.']);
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
