import { configureStore } from '@reduxjs/toolkit';
import { cleanup, render, screen } from '@testing-library/react';
import type React from 'react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n/init';
import { TextMessageBubble } from '@/components/chat/ChatMessageView';
import { MadeByNote } from '@/components/ui/MadeByNote';
import settings from '@/store/slices/settingsSlice';
import ui, { addChatMessage, setReplyMadeBy } from '@/store/slices/uiSlice';

const MADE_BY = { provider: 'openrouter', model: 'a/m', host: 'Example Host', costUsd: 0.002 } as const;

beforeEach(async () => { await i18n.changeLanguage('en'); });
afterEach(cleanup);

describe('the note about the model that wrote a text', () => {
  it('names only what is known', () => {
    const { container, rerender } = render(<MadeByNote madeBy={MADE_BY} />);
    expect(container).toHaveTextContent('Model: a/m (OpenRouter) · Host: Example Host · Reported cost: $0.002');
    rerender(<MadeByNote madeBy={{ provider: 'xai', model: 'grok' }} />);
    expect(container.textContent).toBe('Model: grok (xAI Grok)');
    rerender(<MadeByNote />);
    expect(container).toBeEmptyDOMElement();
  });

  it('follows the language', async () => {
    await i18n.changeLanguage('de');
    const { container } = render(<MadeByNote madeBy={MADE_BY} />);
    expect(container).toHaveTextContent(/Modell: a\/m .*Betreiber: Example Host .*Gemeldete Kosten: 0,002/);
  });

  it('stands under a reply of a model, not under a message of the app', () => {
    const store = configureStore({ reducer: { settings } });
    const wrapper = ({ children }: { children: React.ReactNode }) => <Provider store={store}>{children}</Provider>;
    const { rerender } = render(<TextMessageBubble msg={{ role: 'model', text: 'No.', madeBy: MADE_BY }} />, { wrapper });
    expect(screen.getByText(/Host: Example Host/)).toBeInTheDocument();
    rerender(<TextMessageBubble msg={{ role: 'model', text: 'Stopped.', origin: 'system', madeBy: MADE_BY }} />);
    expect(screen.queryByText(/Host: Example Host/)).toBeNull();
  });

  it('is stored with the reply that is being written, never with an older one', () => {
    const empty = ui(undefined, { type: '@@INIT' });
    const writing = ui(empty, addChatMessage({ role: 'model', text: '', isStreaming: true }));
    expect(ui(writing, setReplyMadeBy(MADE_BY)).chat.messages[0].madeBy).toEqual(MADE_BY);
    const done = ui(empty, addChatMessage({ role: 'model', text: 'Done.' }));
    expect(ui(done, setReplyMadeBy(MADE_BY)).chat.messages[0].madeBy).toBeUndefined();
  });
});
