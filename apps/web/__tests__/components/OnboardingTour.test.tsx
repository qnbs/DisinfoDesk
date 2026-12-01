/** Consent before anything else, on a true and readable basis (#305, #306). */
import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { OnboardingTour } from '@/components/OnboardingTour';
import { PRIVACY_POLICY_VERSION } from '@/config/system';
import { LanguageProvider } from '@/contexts/LanguageContext';
import deOnboarding from '@/locales/de/onboarding.json';
import dePrivacy from '@/locales/de/privacy.json';
import enOnboarding from '@/locales/en/onboarding.json';
import enPrivacy from '@/locales/en/privacy.json';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import { isConsentGateOpen } from '@/utils/consentPolicy';

const TEXTS = { de: { ...deOnboarding, policy: dePrivacy }, en: { ...enOnboarding, policy: enPrivacy } };
const makeStore = () => configureStore({ reducer: { settings: settingsReducer } });
let store: ReturnType<typeof makeStore>;
const config = () => store.getState().settings.config;
const next = (name: string) => screen.getByRole('button', { name });

async function open(language: 'de' | 'en') {
  await i18n.changeLanguage(language);
  store = makeStore();
  store.dispatch(setLanguage(language));
  render(<Provider store={store}><LanguageProvider><nav>behind</nav><OnboardingTour /></LanguageProvider></Provider>);
}

beforeEach(() => void vi.useRealTimers());
afterEach(cleanup);

describe.each(['de', 'en'] as const)('onboarding (%s)', (language) => {
  const texts = TEXTS[language];
  beforeEach(() => open(language));

  it('begins at once, without a staged start', () => {
    expect(screen.getByRole('dialog', { name: texts.language.title })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/boot|kernel|uplink|agent|64TB|gemini/i);
  });

  it('asks for the age, then for the consent, and opens the app only after both', () => {
    fireEvent.click(next(texts.next));
    expect(next(texts.next)).toBeDisabled();
    expect(config().hasAgeConsent).toBe(false);
    fireEvent.click(screen.getByRole('checkbox', { name: texts.age.confirm }));
    fireEvent.click(next(texts.next));
    expect(config().hasAgeConsent).toBe(true);
    expect(isConsentGateOpen(config())).toBe(false);
    expect(next(texts.start)).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: texts.privacy.accept }));
    fireEvent.click(next(texts.start));
    expect(config()).toMatchObject({ hasAcceptedPrivacy: true, acceptedPrivacyVersion: PRIVACY_POLICY_VERSION, hasSeenOnboarding: true });
    expect(isConsentGateOpen(config())).toBe(true);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('behind')).not.toHaveAttribute('inert');
  });

  describe('consent', () => {
    beforeEach(() => {
      fireEvent.click(next(texts.next));
      fireEvent.click(screen.getByRole('checkbox'));
      fireEvent.click(next(texts.next));
    });

    it('lets the whole notice be read before it is accepted', () => {
      const dialog = within(screen.getByRole('dialog'));
      for (const { title, content, details } of texts.policy.sections) {
        for (const text of [title, content, ...details]) expect(dialog.getAllByText(text).length).toBeGreaterThan(0);
      }
    });

    it('does not say that everything stays on the device', () => {
      const text = Object.values(texts.privacy.points).join(' ');
      expect(text).not.toMatch(/100 ?%|bleiben auf deinem Gerät|stays on your device/);
      expect(text).toMatch(/Anbieter|provider/);
    });

    it('cannot be skipped', () => {
      expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual([texts.back, texts.start]);
      fireEvent.click(next(texts.start));
      expect(isConsentGateOpen(config())).toBe(false);
    });
  });

  it('keeps everything behind it out of reach', () => {
    expect(screen.getByText('behind')).toHaveAttribute('inert');
  });

  it('moves the focus into each step, so that it is read out', () => {
    expect(screen.getByRole('heading')).toHaveFocus();
    fireEvent.click(next(texts.next));
    expect(screen.getByRole('heading', { name: texts.age.title })).toHaveFocus();
  });
});

describe('language', () => {
  it('can be changed in the first step, and the choice is announced', async () => {
    await open('de');
    const english = screen.getByRole('button', { name: deOnboarding.language.en });
    expect(english).toHaveAttribute('aria-pressed', 'false');
    await act(async () => void fireEvent.click(english));
    expect(store.getState().settings.language).toBe('en');
    expect(screen.getByRole('button', { name: enOnboarding.language.en })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { name: enOnboarding.language.title })).toBeInTheDocument();
  });
});

describe('a changed notice', () => {
  it('asks again for what is missing, not for the rest', async () => {
    await i18n.changeLanguage('en');
    store = configureStore({
      reducer: { settings: settingsReducer },
      preloadedState: { settings: { ...settingsReducer(undefined, { type: 'x' }), language: 'en' as const } },
    });
    store.dispatch({ type: 'settings/updateSetting', payload: { key: 'hasAgeConsent', value: true } });
    render(<Provider store={store}><LanguageProvider><OnboardingTour /></LanguageProvider></Provider>);
    expect(screen.getByRole('dialog', { name: enOnboarding.privacy.title })).toBeInTheDocument();
  });

  it('receives the focus when it opens after the app has started', async () => {
    await i18n.changeLanguage('en');
    store = makeStore();
    store.dispatch(setLanguage('en'));
    for (const key of ['hasAgeConsent', 'hasSeenOnboarding']) store.dispatch({ type: 'settings/updateSetting', payload: { key, value: true } });
    render(<Provider store={store}><LanguageProvider><OnboardingTour /></LanguageProvider></Provider>);
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => void store.dispatch({ type: 'settings/updateSetting', payload: { key: 'hasSeenOnboarding', value: false } }));
    expect(screen.getByRole('heading', { name: enOnboarding.privacy.title })).toHaveFocus();
  });
});
