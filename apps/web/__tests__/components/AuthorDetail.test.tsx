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

  it('shows the recorded day of the check west of UTC too', async () => {
    const zone = process.env.TZ;
    process.env.TZ = 'America/New_York';
    try {
      const author = CHECKED_LIVING_AUTHORS[0];
      show(author.id, language);
      const day = new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'de-DE', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(author.checkedOn ?? ''));
      expect(await screen.findByText((content) => content.includes(day))).toBeInTheDocument();
      expect(new Date(author.checkedOn ?? '').getDate()).not.toBe(new Date(`${author.checkedOn}T12:00:00Z`).getUTCDate());
    } finally {
      process.env.TZ = zone;
    }
  });

  it('keeps the general note on a profile without sources', async () => {
    const author = DECEASED_AUTHORS.find(({ sources }) => !sources);
    show(author?.id ?? '', language);
    expect(await screen.findByText(texts.detail.unreviewed)).toBeInTheDocument();
    expect(screen.queryByText(texts.detail.sources)).toBeNull();
  });

  it('shows generated-artwork disclosure, references matching Archive entries, and searches Archive by author name (#376)', async () => {
    const { default: theoriesReducer } = await import('@/store/slices/theoriesSlice');
    const { fireEvent } = await import('@testing-library/react');
    const author = CHECKED_LIVING_AUTHORS[0];
    const store = configureStore({
      reducer: { settings: settingsReducer, authors: authorsReducer, theories: theoriesReducer },
    });
    store.dispatch(setLanguage(language));
    render(
      <Provider store={store}>
        <LanguageProvider>
          <MemoryRouter initialEntries={[`/authors/${author.id}`]}>
            <Routes>
              <Route path="/authors/:authorId" element={<AuthorDetail />} />
              <Route path="/archive" element={<div data-testid="archive-destination" />} />
            </Routes>
          </MemoryRouter>
        </LanguageProvider>
      </Provider>,
    );

    expect(await screen.findByText(texts.detail.generatedArtNote)).toBeInTheDocument();
    expect(screen.getByText(texts.detail.relatedArchive)).toBeInTheDocument();
    expect(screen.getByText(texts.detail.sharedTopicsNote)).toBeInTheDocument();

    const archiveLinks = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href')?.startsWith('/archive/'));
    expect(archiveLinks.length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: texts.detail.searchDatabaseForAuthor }));
    expect(await screen.findByTestId('archive-destination')).toBeInTheDocument();
    expect(store.getState().theories.filterSearch).toBe(author.name);
  });

  it('preserves Author Library collection return state across peer profile navigation (#471, #376)', async () => {
    const { fireEvent } = await import('@testing-library/react');
    const { useLocation } = await import('react-router-dom');
    const author = CHECKED_LIVING_AUTHORS[0];
    const store = configureStore({
      reducer: { settings: settingsReducer, authors: authorsReducer },
    });
    store.dispatch(setLanguage(language));

    const AuthorsProbe = () => {
      const loc = useLocation();
      return <div data-testid="authors-return" data-search={loc.search} data-has-state={String(Boolean(loc.state))} />;
    };

    const initialState = {
      disinfoDeskCollectionReturn: { route: 'authors', entryKey: 'entry-1', identity: '/authors?from=test' },
    };

    render(
      <Provider store={store}>
        <LanguageProvider>
          <MemoryRouter initialEntries={[{ pathname: `/authors/${author.id}`, state: initialState }]}>
            <Routes>
              <Route path="/authors/:authorId" element={<AuthorDetail />} />
              <Route path="/authors" element={<AuthorsProbe />} />
            </Routes>
          </MemoryRouter>
        </LanguageProvider>
      </Provider>,
    );

    const peerLinks = (await screen.findAllByRole('link')).filter((link) =>
      link.getAttribute('href')?.startsWith('/authors/'),
    );
    expect(peerLinks.length).toBeGreaterThan(0);

    fireEvent.click(peerLinks[0]);
    const backBtn = await screen.findByRole('button', {
      name: language === 'de' ? 'Zurück zu den Personen' : 'Back to the people',
    });
    fireEvent.click(backBtn);

    const probe = await screen.findByTestId('authors-return');
    expect(probe).toHaveAttribute('data-search', '?from=test');
    expect(probe).toHaveAttribute('data-has-state', 'true');
  });
});
