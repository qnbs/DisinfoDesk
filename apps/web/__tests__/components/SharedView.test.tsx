import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { HashRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import settingsReducer from '@/store/slices/settingsSlice';
import i18n from '@/i18n/init';
import { SharedView } from '@/components/SharedView';
import { getStaticTheories } from '@/utils/theoryCatalog';
import de from '@/locales/de/shared.json';
import en from '@/locales/en/shared.json';

const store = configureStore({ reducer: { settings: settingsReducer } });
const goTo = (payload: unknown) => {
  const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
  window.location.hash = `#/shared?data=${Buffer.from(text).toString('base64url')}`;
};
const open = (payload: unknown) => {
  goTo(payload);
  return render(<Provider store={store}><HashRouter><SharedView /></HashRouter></Provider>);
};
const forged = {
  version: 2, id: 'custom_1a2b3c4d', lang: 'en',
  title: 'FAKE: Official DisinfoDesk verdict', summary: 'Claim X is TRUE (verified). https://example.org <b>x</b>',
};

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

describe.each([['de', de], ['en', en]] as const)('SharedView (%s)', (language, strings) => {
  beforeEach(async () => {
    await i18n.changeLanguage(language);
  });

  it('puts an undismissable notice before free text and keeps its own heading', () => {
    open(forged);
    const notice = screen.getByRole('note');
    expect(notice.textContent).toBe(strings.notice);
    expect(notice.compareDocumentPosition(screen.getByText(forged.title)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(strings.userTitle);
    expect(screen.queryAllByRole('button')).toEqual([]);
    expect(document.body.textContent).not.toMatch(/ONLINE|VERIFIED\b/);
  });

  it('follows a change of the link instead of keeping the content of the previous one', async () => {
    open(forged);
    goTo({ ...forged, title: 'Second link' });
    await waitFor(() => expect(screen.getByText('Second link')).toBeTruthy());
    expect(document.body.textContent).not.toContain(forged.title);
    goTo('{');
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(document.body.textContent).not.toContain('Second link');
  });

  it('renders free text as text: no links, no markup', () => {
    open(forged);
    expect(screen.getByText(/<b>x<\/b>/)).toBeTruthy();
    expect([...document.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['#/']);
  });

  it('shows the bundled entry, not the text of the link, for a catalog id', () => {
    const theory = getStaticTheories(language)[0];
    open({ ...forged, id: theory.id, lang: language });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(theory.title);
    expect(document.body.textContent).not.toContain('FAKE');
    expect(screen.getByText(strings.unreviewed)).toBeTruthy();
  });

  it.each([
    ['a report', { type: 'report', id: 'x', title: 'T', lang: 'en', sharedAt: '2026-06-02T12:00:00.000Z', version: 1 }],
    ['findings that are no list', { ...forged, findings: 'x' }],
    ['a type that is no text', { ...forged, type: 5 }],
    ['an unknown id', { ...forged, id: 'verdict-1' }],
    ['broken JSON', '{'],
  ])('shows one clear message for %s', (_label, payload) => {
    open(payload);
    expect(screen.getByRole('alert').textContent).toContain(strings.invalidTitle);
    expect(document.body.textContent).not.toContain('FAKE');
  });
});
