/** A checked profile shows its sources and when it was checked; the others keep the general note (#139). */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import '@/i18n/init';
import { AuthorDetail } from '@/components/AuthorDetail';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { DECEASED_AUTHORS } from '@/data/authors';
import { CHECKED_LIVING_AUTHORS } from '@/data/authors.checked';
import de from '@/locales/de/authors.json';
import en from '@/locales/en/authors.json';
import authorsReducer from '@/store/slices/authorsSlice';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';

function show(id: string, language: 'de' | 'en') {
  const store = configureStore({ reducer: { settings: settingsReducer, authors: authorsReducer } });
  store.dispatch(setLanguage(language));
  render(
    <Provider store={store}>
      <LanguageProvider>
        <MemoryRouter initialEntries={[`/authors/${id}`]}>
          <Routes><Route path="/authors/:authorId" element={<AuthorDetail />} /></Routes>
        </MemoryRouter>
      </LanguageProvider>
    </Provider>,
  );
}

afterEach(cleanup);

describe.each([['de', de], ['en', en]] as const)('author page (%s)', (language, texts) => {
  it('links the sources of a checked living profile and says when it was checked', async () => {
    const author = CHECKED_LIVING_AUTHORS[0];
    show(author.id, language);
    const links = await screen.findAllByRole('link');
    const external = links.map((link) => link.getAttribute('href')).filter((href) => href?.startsWith('https://'));
    expect(external).toEqual((author.sources ?? []).map(({ url }) => url));
    for (const link of links.filter((item) => item.getAttribute('href')?.startsWith('https://'))) {
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    const [before] = texts.detail.checked.split('{{date}}');
    expect(screen.getByText((content) => content.startsWith(before))).toBeInTheDocument();
    expect(screen.queryByText(texts.detail.unreviewed)).toBeNull();
  });

  it('keeps the general note on a profile without sources', async () => {
    const author = DECEASED_AUTHORS.find(({ sources }) => !sources);
    show(author?.id ?? '', language);
    expect(await screen.findByText(texts.detail.unreviewed)).toBeInTheDocument();
    expect(screen.queryByText(texts.detail.sources)).toBeNull();
  });
});
