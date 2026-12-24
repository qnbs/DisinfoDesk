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
import { episodesOfAuthor, episodesOfTheory, formatsFor, ONLINE_FORMATS } from '@/data/onlineFormats';
import de from '@/locales/de/mediaPage.json';
import en from '@/locales/en/mediaPage.json';
import { buildCorpusDocuments, createLocalRetrievalIndex } from '@/services/hybrid/localRetrieval';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import theoriesReducer, { syncStaticData } from '@/store/slices/theoriesSlice';
import { getStaticTheories } from '@/utils/theoryCatalog';

const EPISODES = ONLINE_FORMATS.flatMap(({ episodes }) => episodes);
/** These wait for an entry of the archive or belong to a profile only. */
const WITHOUT_ENTRY = ['exo-vallee', 'rc-grusch'];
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
    expect(EPISODES.filter(({ theoryIds }) => theoryIds.length === 0).map(({ id }) => id)).toEqual(WITHOUT_ENTRY);
    for (const { theoryIds, guests } of EPISODES) {
      for (const id of theoryIds) expect(THEORY_IDS).toContain(id);
      for (const { authorId } of guests) if (authorId) expect(authors).toContain(authorId);
    }
    for (const id of THEORY_IDS) {
      const episodes = episodesOfTheory(id);
      expect(episodes.length, id).toBeLessThanOrEqual(3);
      expect(episodes.filter(({ format }) => format.kind === 'SCENE').length, id).toBeLessThanOrEqual(1);
    }
  });

  it('links episodes only on the official channels, with a real day and length, and names at least two sources per format', () => {
    expect(new Set(EPISODES.map(({ id }) => id)).size).toBe(EPISODES.length);
    for (const { url, date, seconds } of EPISODES) {
      expect(url).toMatch(/^https:\/\/(www\.youtube\.com\/watch\?v=[\w-]{11}|omny\.fm\/shows\/the-best-of-coast-to-coast-am\/[\w-]+)$/);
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

  it('links neither website nor episodes of a format with a warning', () => {
    const warned = ONLINE_FORMATS.filter(({ warningDe, warningEn }) => warningDe || warningEn);
    expect(warned.map(({ id }) => id)).toEqual(['project-camelot']);
    for (const { platforms, episodes, warningDe, warningEn } of warned) {
      expect([...platforms, ...episodes]).toEqual([]);
      expect(warningDe && warningEn).toBeTruthy();
    }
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
    expect(within(section).getAllByText(texts.kind.TALK)).toHaveLength(4);
    expect(within(section).getAllByText(texts.kindNote.SCENE)).toHaveLength(4);
    expect(within(section).getByText(texts.trait.PARTLY_PAID)).toBeInTheDocument();
    expect(within(section).getByText(texts.noEvidence)).toBeInTheDocument();
    expect(container.querySelector('iframe, img, video, audio')).toBeNull();
  });

  it('warns of a danger to life on the card and on the page, and links nothing of that format', async () => {
    show(<FormatsSection />, language);
    expect(await screen.findByRole('note', { name: texts.warning })).toHaveTextContent('MMS');
    cleanup();
    const { container } = show(<div />, language, '/media/formats/project-camelot');
    expect(await screen.findByRole('note', { name: texts.warning })).toHaveTextContent('CDL');
    expect(screen.queryByRole('region', { name: texts.platforms })).toBeNull();
    expect(screen.queryByRole('region', { name: texts.episodes })).toBeNull();
    expect(container.innerHTML).not.toMatch(/projectcamelot/);
  });

  it('shows an episode at its entry, points to the sources there and says that it is no evidence', async () => {
    show(<WatchAndListen episodes={episodesOfTheory('t42')} theoryId="t42" />, language);
    const box = await screen.findByRole('region', { name: texts.watch });
    expect(within(box).getByText(texts.noEvidence)).toBeInTheDocument();
    expect(within(box).getAllByRole('listitem')).toHaveLength(3);
    expect(within(box).getAllByText(texts.sourcesHere)).toHaveLength(3);
    expect(within(box).getAllByText(texts.kind.SCENE)).toHaveLength(1);
    expect(within(box).getAllByText(texts.sceneNote)).toHaveLength(1);
    expect(within(box).getAllByText(texts.guestClaimsNote)).toHaveLength(1);
    expect(within(box).getAllByRole('link', { name: 'Bob Lazar' })[0]).toHaveAttribute('href', '/authors/a28');
    const episode = within(box).getByRole('link', { name: /#1315/ });
    expect(episode).toHaveAttribute('rel', 'noopener noreferrer');
    expect(episode.closest('li')).toHaveTextContent('2019');
    expect(episode.closest('li')).toHaveTextContent(texts.minutes.replace('{{minutes}}', '135'));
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

it('puts formats in the language of the reader first', () => {
  expect(formatsFor('de')[0].id).toBe('exomagazin');
  expect(formatsFor('en')[0].id).toBe('the-why-files');
  expect(formatsFor('de')).toHaveLength(ONLINE_FORMATS.length);
});

it('links guests with a profile in both directions', () => {
  expect(episodesOfAuthor('a6').map(({ episode }) => episode.id)).toEqual(['c2c-marrs']);
  expect(episodesOfAuthor('a15').map(({ episode }) => episode.id)).toEqual(['exo-vallee']);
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
