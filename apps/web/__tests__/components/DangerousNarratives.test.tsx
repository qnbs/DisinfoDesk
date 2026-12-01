/** A list with a stated limit instead of a staged control room (#305, F-09). */
import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n/init';
import { DangerousNarratives } from '@/components/DangerousNarratives';
import { LanguageProvider } from '@/contexts/LanguageContext';
import de from '@/locales/de/dangerPage.json';
import en from '@/locales/en/dangerPage.json';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import theoriesReducer, { syncStaticData } from '@/store/slices/theoriesSlice';
import uiReducer from '@/store/slices/uiSlice';
import { DangerLevel, DangerLevelEn } from '@/types';
import { getStaticTheories } from '@/utils/theoryCatalog';

const LEVELS = { de: DangerLevel, en: DangerLevelEn };
const Place = () => <p data-testid="place">{useLocation().pathname}</p>;
const makeStore = () => configureStore({ reducer: { settings: settingsReducer, theories: theoriesReducer, ui: uiReducer } });
let store: ReturnType<typeof makeStore>;

async function show(language: 'de' | 'en') {
  await i18n.changeLanguage(language);
  store = makeStore();
  store.dispatch(setLanguage(language));
  store.dispatch(syncStaticData());
  render(<Provider store={store}><LanguageProvider><MemoryRouter initialEntries={['/dangerous']}><DangerousNarratives /><Place /></MemoryRouter></LanguageProvider></Provider>);
}
const titles = () => screen.getAllByRole('listitem').map((item) => item.querySelector('a')!.textContent);

afterEach(cleanup);

describe.each([['de', de], ['en', en]] as const)('narratives (%s)', (language, texts) => {
  const { HIGH, EXTREME } = LEVELS[language];
  const expected = (...levels: string[]) => getStaticTheories(language).filter(({ dangerLevel }) => levels.includes(dangerLevel))
    .map(({ title }) => title).sort(new Intl.Collator(language).compare);
  beforeEach(() => show(language));

  it('lists every entry of the two highest levels by title, not by a score', () => {
    expect(expected(HIGH, EXTREME).length).toBeGreaterThan(10);
    expect(titles()).toEqual(expected(HIGH, EXTREME));
  });

  it('can be limited to one level', () => {
    fireEvent.change(screen.getByRole('combobox', { name: texts.filter }), { target: { value: EXTREME } });
    expect(titles()).toEqual(expected(EXTREME));
  });

  it('says first that the classification has no documented method', () => {
    expect(screen.getByRole('note')).toHaveTextContent(texts.limits);
    expect(texts.limits).toMatch(/Methode|method/);
  });

  it('shows no number, alarm level or ranking of people', () => {
    const { textContent } = screen.getByRole('list');
    expect(textContent).not.toMatch(/%|VIRAL|IMPACT|DEFCON/);
    expect(document.querySelector('canvas, svg[role="img"], [class*="recharts"]')).toBeNull();
    expect(JSON.stringify(texts)).not.toMatch(/defcon|omega|pathogen|encrypt|verschlüssel|containment|neutralis|live/i);
  });

  it('opens the chat with a question that presupposes no answer', () => {
    const [button] = screen.getAllByRole('button', { name: new RegExp(texts.ask) });
    fireEvent.click(button);
    expect(screen.getByTestId('place')).toHaveTextContent('/chat');
    const { contextId, messages, input } = store.getState().ui.chat as unknown as { contextId?: string; messages: { text: string }[]; input?: string };
    expect(JSON.stringify([contextId, messages, input])).toContain(titles()[0]);
    expect(texts.question).not.toMatch(/debunk|widerleg|strateg|deconstruct|dekonstru/i);
  });
});
