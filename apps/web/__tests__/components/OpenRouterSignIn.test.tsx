import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { OpenRouterSignIn } from '@/components/settings/OpenRouterSignIn';
import en from '@/locales/en/settings.json';
import { finishOpenRouterSignIn, startOpenRouterSignIn } from '@/services/aiProviderService';
import { canSignIn, hasSignInReturn, takeSignInReturn } from '@/services/openRouter/signIn';
import settings from '@/store/slices/settingsSlice';

vi.mock('@/services/aiProviderService', () => ({ finishOpenRouterSignIn: vi.fn(), startOpenRouterSignIn: vi.fn() }));
vi.mock('@/services/openRouter/signIn', () => ({ canSignIn: vi.fn(), hasSignInReturn: vi.fn(), takeSignInReturn: vi.fn() }));

const texts = en.openRouter.signIn;
const ANSWER = { code: 'abc', verifier: 'secret' };
const onSignedIn = vi.fn();
const show = () => render(<Provider store={configureStore({ reducer: { settings } })}><OpenRouterSignIn onSignedIn={onSignedIn} /></Provider>);
const comeBackWith = (answer: ReturnType<typeof takeSignInReturn>) => {
  vi.mocked(hasSignInReturn).mockReturnValue(answer !== null);
  vi.mocked(takeSignInReturn).mockReturnValueOnce(answer);
};

beforeEach(async () => {
  await i18n.changeLanguage('en');
  vi.resetAllMocks();
  vi.mocked(canSignIn).mockReturnValue(true);
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

it('finishes the sign-in after the way back and says so', async () => {
  comeBackWith(ANSWER);
  vi.mocked(finishOpenRouterSignIn).mockResolvedValue();
  show();
  expect(await screen.findByText(texts.done)).toHaveFocus();
  expect(finishOpenRouterSignIn).toHaveBeenCalledExactlyOnceWith(ANSWER);
  expect(onSignedIn).toHaveBeenCalledOnce();
});

it.each([['foreign', texts.foreign], [ANSWER, texts.failed]] as const)('reports %j without a stored key', async (answer, text) => {
  comeBackWith(answer);
  vi.mocked(finishOpenRouterSignIn).mockRejectedValue(new Error('PROVIDER_KEY_REJECTED'));
  show();
  expect(await screen.findByText(text)).toBeInTheDocument();
  expect(onSignedIn).not.toHaveBeenCalled();
});

it('says when it cannot start, and does not exist where OpenRouter could not come back to', async () => {
  comeBackWith(null);
  vi.mocked(startOpenRouterSignIn).mockRejectedValue(new Error('AI_POLICY_UNAVAILABLE'));
  const { unmount } = show();
  fireEvent.click(screen.getByRole('button', { name: texts.start }));
  expect(await screen.findByText(texts.failed)).toBeInTheDocument();
  unmount();
  vi.mocked(canSignIn).mockReturnValue(false);
  expect(show().container).toBeEmptyDOMElement();
});
