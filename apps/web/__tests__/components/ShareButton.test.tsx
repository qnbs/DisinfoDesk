import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import i18n from '@/i18n/init';
import settingsReducer from '@/store/slices/settingsSlice';
import { getStaticTheories } from '@/utils/theoryCatalog';
import de from '@/locales/de/shared.json';
import en from '@/locales/en/shared.json';

const { showToast, copyShareLink } = vi.hoisted(() => ({ showToast: vi.fn(), copyShareLink: vi.fn() }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ showToast }) }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'de' }) }));
vi.mock('@/services/shareService', async (original) => ({ ...(await original<object>()), copyShareLink }));
import { ShareButton } from '@/components/ShareButton';

const store = configureStore({ reducer: { settings: settingsReducer } });
const theory = getStaticTheories('de')[0];

beforeEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe.each([['de', de], ['en', en]] as const)('ShareButton (%s)', (language, strings) => {
  it.each([[true, 'copied', 'success'], [false, 'copyFailed', 'error']] as const)('says whether copying worked: %s', async (ok, key, kind) => {
    await i18n.changeLanguage(language);
    copyShareLink.mockResolvedValue(ok);
    render(<Provider store={store}><ShareButton theory={theory} /></Provider>);
    fireEvent.click(screen.getByRole('button', { name: strings.action }));
    await waitFor(() => expect(showToast).toHaveBeenCalledWith(strings[key], kind));
    const encoded = String(copyShareLink.mock.calls[0][0]).split('data=')[1];
    expect(JSON.parse(Buffer.from(encoded, 'base64url').toString())).toEqual({ version: 2, id: theory.id, lang: 'de' });
  });
});
