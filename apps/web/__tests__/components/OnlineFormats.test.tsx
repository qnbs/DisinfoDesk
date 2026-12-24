import { configureStore } from '@reduxjs/toolkit';
import { cleanup, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import '@/i18n/init';
import { FormatDetail } from '@/components/formats/FormatDetail';
import { FormatsSection } from '@/components/formats/FormatsSection';
import { WatchAndListen } from '@/components/formats/WatchAndListen';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { AUTHORS_FULL } from '@/data/enriched';
import { episodesOfAuthor, episodesOfTheory, ONLINE_FORMATS } from '@/data/onlineFormats';
import de from '@/locales/de/mediaPage.json';
import en from '@/locales/en/mediaPage.json';
import { buildCorpusDocuments, createLocalRetrievalIndex } from '@/services/hybrid/localRetrieval';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import theoriesReducer, { syncStaticData } from '@/store/slices/theoriesSlice';
import { getStaticTheories } from '@/utils/theoryCatalog';

const EPISODES = ONLINE_FORMATS.flatMap(({ episodes }) => episodes);
const THEORY_IDS = getStaticTheories('en').map(({ id }) => id);

function show(ui: React.ReactElement, language: 'de' | 'en' = 'en', path = '/') {
  const store = configureStore({ reducer: { settings: settingsReducer, theories: theoriesReducer } });
  store.dispatch(setLanguage(language));
  store.dispatch(syncStaticData());
  return render(
    <Provider store={store}>
      <LanguageProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/" element={ui} />
            <Route path="/media/formats/:formatId" element={<FormatDetail />} />
          </Routes>
        </MemoryRouter>
      </LanguageProvider>
    </Provider>,
  );
}

afterEach(cleanup);

describe('data of the channels, podcasts and shows', () => {
  it('links only existing entries and profiles, with at most three episodes per entry', () => {
    const authors = AUTHORS_FULL.map(({ id }) => id);
    for (const { theoryIds, guests } of EPISODES) {
      expect(theoryIds.length).toBeGreaterThan(0);
      for (const id of theoryIds) expect(THEORY_IDS).toContain(id);
      for (const { authorId } of guests) if (authorId) expect(authors).toContain(authorId);
    }
    for (const id of THEORY_IDS) expect(episodesOfTheory(id).length, id).toBeLessThanOrEqual(3);
  });

  it('links episodes only on YouTube, with a real day and length, and names at least two sources per format', () => {
    expect(new Set(EPISODES.map(({ id }) => id)).size).toBe(EPISODES.length);
    for (const { url, date, seconds } of EPISODES) {
      expect(url).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
      expect(new Date(date).toISOString().slice(0, 10)).toBe(date);
      expect(seconds).toBeGreaterThan(0);
    }
    for (const { sources, platforms } of ONLINE_FORMATS) {
      expect(sources.length).toBeGreaterThanOrEqual(2);
      for (const { url } of [...sources, ...platforms]) expect(url).toMatch(/^https:\/\//);
    }
  });

  it('explains the label of a guest once above the list, not with every episode', () => {
    expect(JSON.stringify(EPISODES)).not.toMatch(/Gegenposition|opposing view/);
    show(<WatchAndListen episodes={episodesOfTheory('t44')} theoryId="t44" />);
    expect(screen.queryByText(en.formats.guestClaimsNote)).toBeNull();
  });

  it('has no percentages and no rating', () => {
    expect(JSON.stringify(ONLINE_FORMATS)).not.toMatch(/\d ?%|percent|Prozent|score|rating/i);
  });
});

describe.each([['de', de.formats], ['en', en.formats]] as const)('channels, podcasts and shows (%s)', (language, texts) => {
  it('lists the formats with their kind and without anything loaded from elsewhere', async () => {
    const { container } = show(<FormatsSection />, language);
    const section = await screen.findByRole('region', { name: texts.title });
    for (const { name, id } of ONLINE_FORMATS) expect(within(section).getByRole('link', { name })).toHaveAttribute('href', `/media/formats/${id}`);
    expect(within(section).getAllByText(texts.kind.TALK)).toHaveLength(2);
    expect(within(section).getByText(texts.noEvidence)).toBeInTheDocument();
    expect(container.querySelector('iframe, img, video, audio')).toBeNull();
  });

  it('shows an episode at its entry, points to the sources there and says that it is no evidence', async () => {
    show(<WatchAndListen episodes={episodesOfTheory('t42')} theoryId="t42" />, language);
    const box = await screen.findByRole('region', { name: texts.watch });
    expect(within(box).getByText(texts.noEvidence)).toBeInTheDocument();
    expect(within(box).getAllByRole('listitem')).toHaveLength(2);
    expect(within(box).getAllByText(texts.sourcesHere)).toHaveLength(2);
    expect(within(box).getAllByText(texts.guestClaimsNote)).toHaveLength(1);
    expect(within(box).getAllByRole('link', { name: 'Bob Lazar' })[0]).toHaveAttribute('href', '/authors/a28');
    const episode = within(box).getByRole('link', { name: /#1315/ });
    expect(episode).toHaveAttribute('rel', 'noopener noreferrer');
    expect(within(box).getByText(/2019/)).toHaveTextContent(texts.minutes.replace('{{minutes}}', '135'));
  });

  it('describes a format with strengths, limits and sources', async () => {
    show(<div />, language, '/media/formats/the-why-files');
    expect(await screen.findByRole('heading', { level: 1, name: 'The Why Files' })).toBeInTheDocument();
    for (const label of [texts.strengths, texts.limits]) expect(screen.getByText(label)).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: texts.sources })).getByRole('link', { name: new RegExp(texts.ownStatement) })).toBeInTheDocument();
  });
});

it('shows no box where no episode fits, and says so for an unknown format', async () => {
  const { container } = show(<WatchAndListen episodes={episodesOfTheory('t1')} />);
  expect(container).toBeEmptyDOMElement();
  cleanup();
  show(<div />, 'en', '/media/formats/unknown');
  expect(await screen.findByRole('heading', { name: en.formats.notFound })).toBeInTheDocument();
});

it('links guests with a profile in both directions', () => {
  expect(episodesOfAuthor('a28').map(({ episode }) => episode.id)).toEqual(['jre-1315', 'jre-2479']);
  expect(episodesOfAuthor('a19').map(({ episode }) => episode.id)).toEqual(['jre-2136']);
});

it('finds a format in the search by name and by guest, but gives none to the assistant', () => {
  const corpus = { language: 'en', theories: [], authors: [], media: [] } as const;
  const index = createLocalRetrievalIndex(buildCorpusDocuments({ ...corpus, formats: ONLINE_FORMATS }));
  expect(index.search('why files').hits[0].link).toBe('/media/formats/the-why-files');
  expect(index.search('Morehouse').hits[0].link).toBe('/media/formats/danny-jones-podcast');
  expect(buildCorpusDocuments(corpus)).toEqual([]);
});
