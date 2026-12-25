import { configureStore } from '@reduxjs/toolkit';
import { cleanup, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import '@/i18n/init';
import { ContextNotice, MediaEntries, MediaSources, RelatedMedia, WhatIsTrue } from '@/components/media/MediaContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { MEDIA_ITEMS } from '@/data/media';
import { EXPLAINER_BOOKS_MEDIA } from '@/data/media.books.explainers';
import { SCENE_BOOKS_A_MEDIA } from '@/data/media.books.scene.a';
import { SCENE_BOOKS_B_MEDIA } from '@/data/media.books.scene.b';
import { COMICS_GAMES_MEDIA } from '@/data/media.comics.games';
import { DOCUMENTARY_MEDIA } from '@/data/media.documentaries';
import { FILMS_A_MEDIA } from '@/data/media.films.a';
import { FILMS_B_MEDIA } from '@/data/media.films.b';
import { FILMS_C_MEDIA } from '@/data/media.films.c';
import { HOAX_MEDIA } from '@/data/media.hoaxes';
import { NOVELS_MEDIA } from '@/data/media.novels';
import { SERIES_MEDIA } from '@/data/media.series';
import de from '@/locales/de/mediaPage.json';
import en from '@/locales/en/mediaPage.json';
import { buildCorpusDocuments, createLocalRetrievalIndex } from '@/services/hybrid/localRetrieval';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import theoriesReducer, { syncStaticData } from '@/store/slices/theoriesSlice';
import { mediaSources, mediaTitle, topComplexity } from '@/utils/mediaItems';
import { buildMediaReport } from '@/utils/mediaReport';
import { getStaticTheories } from '@/utils/theoryCatalog';

/** Every work that was added with sources. */
const SOURCED = [
  ...HOAX_MEDIA,
  ...DOCUMENTARY_MEDIA,
  ...FILMS_A_MEDIA,
  ...FILMS_B_MEDIA,
  ...FILMS_C_MEDIA,
  ...SERIES_MEDIA,
  ...COMICS_GAMES_MEDIA,
  ...NOVELS_MEDIA,
  ...EXPLAINER_BOOKS_MEDIA,
  ...SCENE_BOOKS_A_MEDIA,
  ...SCENE_BOOKS_B_MEDIA,
];
const sourceSite = (url: string) => {
  const host = new URL(url).hostname;
  return host.endsWith('.wikipedia.org') ? 'wikipedia.org' : host;
};
const item = (id: string) => MEDIA_ITEMS.find((candidate) => candidate.id === id)!;

function show(ui: React.ReactElement, language: 'de' | 'en' = 'de') {
  const store = configureStore({ reducer: { settings: settingsReducer, theories: theoriesReducer } });
  store.dispatch(setLanguage(language));
  store.dispatch(syncStaticData());
  return render(<Provider store={store}><LanguageProvider><MemoryRouter>{ui}</MemoryRouter></LanguageProvider></Provider>);
}

afterEach(cleanup);

describe('data of the radio plays, documentaries and hoaxes', () => {
  it('has ids of its own, a source, and texts in both languages', () => {
    expect(SOURCED).toHaveLength(87);
    expect(new Set(MEDIA_ITEMS.map(({ id }) => id)).size).toBe(MEDIA_ITEMS.length);
    for (const entry of SOURCED) {
      expect(mediaSources(entry, '').length, entry.id).toBeGreaterThan(0);
      for (const text of [entry.descriptionDe, entry.descriptionEn, entry.factCheckNoteDe, entry.factCheckNoteEn]) {
        expect(text?.length, entry.id).toBeGreaterThan(40);
      }
    }
  });

  it('refers to existing entries and has no rating and no percentage', () => {
    const entries = getStaticTheories('en').map(({ id }) => id);
    for (const entry of SOURCED) {
      expect((entry.theoryIds ?? []).filter((id) => !entries.includes(id)), entry.id).toEqual([]);
      expect([entry.complexity, entry.realityScore, entry.factCheckVerdict], entry.id).toEqual([undefined, undefined, undefined]);
    }
  });

  it('says for every hoax what it was made as, in both languages', () => {
    for (const { type, hoaxForm, id } of SOURCED) {
      expect(Boolean(hoaxForm), id).toBe(type === 'HOAX');
      if (hoaxForm) expect([de.hoaxForm[hoaxForm], en.hoaxForm[hoaxForm]].every(Boolean)).toBe(true);
      expect([de.type[type], en.type[type]].every(Boolean)).toBe(true);
    }
  });
});

describe('works that are shown only with context', () => {
  const shown = MEDIA_ITEMS.filter(({ contextOnly }) => contextOnly);

  it('requires at least two independent source sites for every batch added after group 1', () => {
    for (const entry of [
      ...DOCUMENTARY_MEDIA,
      ...FILMS_A_MEDIA,
      ...FILMS_B_MEDIA,
      ...FILMS_C_MEDIA,
      ...SERIES_MEDIA,
      ...COMICS_GAMES_MEDIA,
      ...NOVELS_MEDIA,
      ...EXPLAINER_BOOKS_MEDIA,
      ...SCENE_BOOKS_A_MEDIA,
      ...SCENE_BOOKS_B_MEDIA,
    ]) {
      const sites = new Set((entry.sources ?? []).map(({ url }) => sourceSite(url)));
      expect(sites.size, entry.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('are the works that the owner marked', () => {
    expect(shown.map(({ title }) => title)).toEqual([
      'Loose Change', 'Plandemic', 'Zeitgeist: The Movie', 'Unacknowledged', 'Bob Lazar: Area 51 & Flying Saucers',
      'Ancient Apocalypse', 'The Age of Disclosure',
      'The Protocols of the Elders of Zion', 'Worlds in Collision', 'They Knew Too Much About Flying Saucers',
      "Earth's Shifting Crust", 'Le Matin des magiciens', 'Erinnerungen an die Zukunft',
      'None Dare Call It Conspiracy', 'The 12th Planet',
      "We Never Went to the Moon: America's Thirty Billion Dollar Swindle",
      'The Philadelphia Experiment: Project Invisibility',
      'The Holy Blood and the Holy Grail',
      'Crossfire: The Plot That Killed Kennedy',
      'Behold a Pale Horse',
      'Fingerprints of the Gods',
      'Das erfundene Mittelalter',
    ]);
  });

  it('link only to pages that explain or refute them, never to a place to watch or buy', () => {
    const allowed = [
      'www.nist.gov',
      'www.factcheck.org',
      'en.wikipedia.org',
      'de.wikipedia.org',
      'archive.skeptic.com',
      'www.skeptic.com',
      'www.hollywoodreporter.com',
      'pmc.ncbi.nlm.nih.gov',
      'www.vice.com',
      'www.theguardian.com',
      'variety.com',
      'encyclopedia.ushmm.org',
      'www.smithsonianmag.com',
      'skeptoid.com',
      'www.scientificamerican.com',
      'www.salon.com',
      'archive.nytimes.com',
      'www.deutschlandfunk.de',
      'taz.de',
    ];
    for (const entry of shown) {
      expect(entry.sourceUrl).toBeUndefined();
      for (const { url } of entry.sources!) expect(allowed).toContain(new URL(url).hostname);
      show(<><MediaSources item={entry} /><ContextNotice item={entry} /></>);
      expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(entry.sources!.map(({ url }) => url));
      cleanup();
    }
  });

  it('explains the antisemitic forgery background of The Protocols on the card in both languages', () => {
    const protocols = item('m98');
    expect(protocols.contextOnly).toBe(true);
    expect(protocols.descriptionDe.toLowerCase()).toContain('antisemit');
    expect(protocols.descriptionDe.toLowerCase()).toContain('fälschung');
    expect(protocols.descriptionEn.toLowerCase()).toContain('antisemit');
    expect(protocols.descriptionEn.toLowerCase()).toContain('forgery');
  });

  it('carry the notice on the card, on the page and in the report; other works do not', () => {
    show(<><ContextNotice item={item('m35')} short /><ContextNotice item={item('m35')} /></>);
    expect(screen.getByText(de.context.short)).toBeInTheDocument();
    expect(screen.getByText(de.context.long)).toBeInTheDocument();
    const t = (key: string) => key;
    expect(buildMediaReport(item('m35'), null, 'de', t).findings[0]).toBe('mediaPage.context.long');
    expect(buildMediaReport(item('m26'), null, 'de', t).findings).not.toContain('mediaPage.context.long');
    cleanup();
    expect(show(<ContextNotice item={item('m26')} />).container).toBeEmptyDOMElement();
  });
});

it('says what is true, in the language of the reader, and nothing for works without a note', () => {
  show(<WhatIsTrue item={item('m35')} />, 'en');
  expect(screen.getByRole('heading', { name: en.context.whatIsTrue })).toBeInTheDocument();
  expect(screen.getByText(item('m35').factCheckNoteEn!)).toBeInTheDocument();
  cleanup();
  expect(show(<WhatIsTrue item={item('m1')} />).container).toBeEmptyDOMElement();
});

describe('links between works, entries and profiles', () => {
  it('lead from a work to its entry', () => {
    show(<MediaEntries item={item('m32')} />);
    expect(screen.getByRole('link', { name: 'Roswell-Zwischenfall' })).toHaveAttribute('href', '/archive/t17');
    cleanup();
    expect(show(<MediaEntries item={item('m1')} />).container).toBeEmptyDOMElement();
  });

  it('lead from an entry and from a profile to the work, with the notice where it is needed', () => {
    show(<RelatedMedia theoryId="t48" />);
    const [podcast, film] = screen.getAllByRole('listitem');
    expect(within(podcast).getByRole('link')).toHaveAttribute('href', '/media/m28');
    expect(within(podcast).queryByText(de.context.short)).toBeNull();
    expect(within(film).getByRole('link', { name: 'Plandemic' })).toBeInTheDocument();
    expect(within(film).getByText(de.context.short)).toBeInTheDocument();
    cleanup();
    show(<RelatedMedia authorId="a62" />, 'en');
    expect(screen.getByRole('link', { name: /Ken Jebsen/ })).toHaveAttribute('href', '/media/m28');
    cleanup();
    expect(show(<RelatedMedia theoryId="t2" />).container).toBeEmptyDOMElement();
  });
});

it('counts only rated works for the most frequent complexity', () => {
  expect(topComplexity(HOAX_MEDIA)).toBe('-');
  expect(topComplexity([item('m1'), ...HOAX_MEDIA])).toBe('MINDBENDING');
});

describe('titles', () => {
  it('are German in German and original in English, and the search knows both', () => {
    const film = item('m33');
    expect(mediaTitle(film, 'de')).toBe('Kubrick, Nixon und der Mann im Mond');
    expect(mediaTitle(film, 'en')).toBe('Opération Lune');
    const documents = buildCorpusDocuments({ language: 'de', theories: [], authors: [], media: MEDIA_ITEMS, formats: [] });
    const found = createLocalRetrievalIndex(documents);
    expect(JSON.stringify(documents.find(({ id }) => id === 'm33'))).toContain('Opération Lune');
    expect(found).toBeDefined();
  });

  it('of older items with a single address get the label of the source', () => {
    expect(mediaSources({ ...item('m1'), sourceUrl: 'https://example.org/' }, 'Quelle')).toEqual([{ title: 'The Matrix Quelle', url: 'https://example.org/' }]);
    expect(mediaSources(item('m1'), 'Quelle')).toEqual([]);
  });
});
