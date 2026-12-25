/** A list with a stated limit instead of a staged control room (#305, F-09). */
import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n/init';
import { DangerousNarratives } from '@/components/DangerousNarratives';
import { LanguageProvider } from '@/contexts/LanguageContext';
import de from '@/locales/de/dangerPage.json';
import en from '@/locales/en/dangerPage.json';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import theoriesReducer, { syncStaticData, updateTheory } from '@/store/slices/theoriesSlice';
import uiReducer from '@/store/slices/uiSlice';
import { DangerLevel, DangerLevelEn } from '@/types';
import { countLinkedTheories, getStaticTheories, resolveLinkedTheories } from '@/utils/theoryCatalog';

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
  const expected = (...levels: string[]) => getStaticTheories(language)
    .filter(({ dangerLevel }) => Boolean(dangerLevel && levels.includes(dangerLevel)))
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

  it('filters by tier telemetry button and category bar using real catalog counts', () => {
    const extremeBtn = screen.getByRole('button', { name: new RegExp(texts.stats.extreme) });
    expect(extremeBtn).toHaveTextContent(String(expected(EXTREME).length));
    fireEvent.click(extremeBtn);
    expect(extremeBtn).toHaveAttribute('aria-pressed', 'true');
    expect(titles()).toEqual(expected(EXTREME));

    // Clicking the same tier button again restores all consequential entries
    fireEvent.click(extremeBtn);
    expect(titles()).toEqual(expected(HIGH, EXTREME));

    // Clicking a real category bar narrows to that category
    const sampleCategory = getStaticTheories(language).find(({ dangerLevel }) => dangerLevel === EXTREME)!.category;
    const categoryBtn = screen.getByRole('button', { name: new RegExp(sampleCategory.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) });
    fireEvent.click(categoryBtn);
    expect(categoryBtn).toHaveAttribute('aria-pressed', 'true');
    const expectedInCategory = getStaticTheories(language)
      .filter(({ dangerLevel, category }) => (dangerLevel === HIGH || dangerLevel === EXTREME) && category === sampleCategory)
      .map(({ title }) => title)
      .sort(new Intl.Collator(language).compare);
    expect(titles()).toEqual(expectedInCategory);
  });

  it('filters by search query and recovers cleanly from empty search results', () => {
    const searchInput = screen.getByRole('searchbox', { name: texts.searchLabel });
    const firstTitle = expected(HIGH, EXTREME)[0];
    fireEvent.change(searchInput, { target: { value: firstTitle } });
    expect(titles()).toContain(firstTitle);
    expect(titles().length).toBeLessThan(expected(HIGH, EXTREME).length);

    fireEvent.change(searchInput, { target: { value: 'zzz-no-narrative-matches-this-999' } });
    expect(screen.getByText(texts.emptyTitle)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: texts.resetFilters })[0]);
    expect(titles()).toEqual(expected(HIGH, EXTREME));
  });
});

describe('language switching on consequential narratives', () => {
  it('translates the selected tier across DE and EN instead of hiding and resurfacing a stale filter', async () => {
    await show('de');
    fireEvent.change(screen.getByRole('combobox', { name: de.filter }), { target: { value: DangerLevel.EXTREME } });
    const expectedDe = getStaticTheories('de')
      .filter(({ dangerLevel }) => dangerLevel === DangerLevel.EXTREME)
      .map(({ title }) => title)
      .sort(new Intl.Collator('de').compare);
    expect(titles()).toEqual(expectedDe);

    // Switch to English: the Extreme tier stays active in English rather than disappearing silently
    await act(async () => {
      await i18n.changeLanguage('en');
      store.dispatch(setLanguage('en'));
    });
    const expectedEn = getStaticTheories('en')
      .filter(({ dangerLevel }) => dangerLevel === DangerLevelEn.EXTREME)
      .map(({ title }) => title)
      .sort(new Intl.Collator('en').compare);
    expect(screen.getByRole('combobox', { name: en.filter })).toHaveValue(DangerLevelEn.EXTREME);
    expect(titles()).toEqual(expectedEn);

    // Clearing in English keeps it cleared when switching back to German
    fireEvent.change(screen.getByRole('combobox', { name: en.filter }), { target: { value: '' } });
    await act(async () => {
      await i18n.changeLanguage('de');
      store.dispatch(setLanguage('de'));
    });
    expect(screen.getByRole('combobox', { name: de.filter })).toHaveValue('');
  });
});

describe('linked catalog entries contract', () => {
  it('excludes self-links and matches resolved navigable entries', async () => {
    await show('en');
    // The catalog itself has no self-links any more, so an edited entry stands in.
    const stored = getStaticTheories('en').find(({ id }) => id === 't7')!;
    const qanon = { ...stored, relatedIds: [...stored.relatedIds!, 't7'] };
    const catalog = getStaticTheories('en').map((entry) => (entry.id === 't7' ? qanon : entry));
    act(() => { store.dispatch(updateTheory({ lang: 'en', theory: qanon })); });

    const navigable = resolveLinkedTheories(qanon, catalog);
    expect(navigable.some(({ id }) => id === 't7')).toBe(false);
    expect(navigable.length).toBeLessThan(qanon.relatedIds!.length);

    const card = screen.getByRole('link', { name: qanon.title }).closest('li')!;
    expect(card).toHaveTextContent(en.related_other.replace('{{count}}', String(navigable.length)));
    expect(card).not.toHaveTextContent(en.related_other.replace('{{count}}', String(qanon.relatedIds!.length)));
  });

  it.each(['de', 'en'] as const)('has no entry in the catalog that links to itself (%s)', (language) => {
    expect(getStaticTheories(language).filter(({ id, relatedIds }) => relatedIds?.includes(id)).map(({ id }) => id)).toEqual([]);
  });

  it('deduplicates repeated IDs and ignores unresolved or non-theory references', () => {
    const catalog = getStaticTheories('en');
    const catalogIds = new Set(catalog.map(({ id }) => id));
    const sample = {
      ...catalog[0],
      id: 't5',
      relatedIds: ['t5', 't7', 't7', 'm6', 'nonexistent-id', 't9'],
    };
    expect(countLinkedTheories(sample, catalogIds)).toBe(2);
    expect(resolveLinkedTheories(sample, catalog).map(({ id }) => id).sort()).toEqual(['t7', 't9']);
  });
});
