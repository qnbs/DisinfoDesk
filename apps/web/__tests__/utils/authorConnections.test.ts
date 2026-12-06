import { describe, expect, it } from 'vitest';
import { findAuthorRelatedTheories, findCoIndexedAuthors } from '@/utils/authorConnections';
import { CHECKED_LIVING_AUTHORS } from '@/data/authors.checked';
import { THEORIES_DE, THEORIES_EN } from '@/data';
import type { Author, Theory } from '@/types';

const makeTheory = (overrides: Partial<Theory>): Theory => ({
  id: 't-custom',
  title: 'Custom Entry',
  category: 'Modern',
  shortDescription: 'Summary text.',
  originYear: '2020',
  dangerLevel: 'Low',
  popularity: 50,
  tags: [],
  isUserCreated: false,
  ...overrides,
});

describe('authorConnections (#376)', () => {
  it('matches explicit linkedAuthorIds before full-name mentions and avoids substring false positives', () => {
    const author: Pick<Author, 'id' | 'name'> = { id: 'a5', name: 'David Icke' };
    const theories = [
      makeTheory({ id: 't-mention', title: 'Reptilian Myth', shortDescription: 'Popularized by David Icke in the 1990s.' }),
      makeTheory({ id: 't-linked', title: 'Explicit Link', shortDescription: 'No name here.', linkedAuthorIds: ['a5'] }),
      makeTheory({ id: 't-false', title: 'David Ickesdale', shortDescription: 'Different surname should not match.' }),
      makeTheory({ id: 't-boundary', title: 'King David', shortDescription: 'Icke is a surname.' }),
    ];

    const result = findAuthorRelatedTheories(author, theories);
    expect(result.map((item) => item.id)).toEqual(['t-linked', 't-mention']);
  });

  it('matches diacritic author names across the real DE and EN catalogs', () => {
    const daniken: Pick<Author, 'id' | 'name'> = { id: 'a18', name: 'Erich von Däniken' };
    const deMatches = findAuthorRelatedTheories(daniken, THEORIES_DE);
    const enMatches = findAuthorRelatedTheories(daniken, THEORIES_EN);
    expect(deMatches.length).toBeGreaterThan(0);
    expect(enMatches.length).toBeGreaterThan(0);

    const icke = CHECKED_LIVING_AUTHORS[0];
    expect(findAuthorRelatedTheories(icke, THEORIES_EN).length).toBeGreaterThan(0);
  });

  it('finds co-indexed authors by shared focus areas deterministically without returning self', () => {
    const base: Author = {
      id: 'a-base',
      name: 'Base Author',
      lifespan: '1950–',
      nationality: 'British',
      imagePlaceholder: 'BA',
      bioDe: '',
      bioEn: '',
      focusAreas: ['Reptilians', 'NWO'],
      keyWorks: [],
    };
    const peerTwoShared: Author = { ...base, id: 'a-two', name: 'Zeta Author', focusAreas: ['nwo', 'Reptilians'] };
    const peerOneShared: Author = { ...base, id: 'a-one', name: 'Alpha Author', focusAreas: ['NWO', 'Other'] };
    const unrelated: Author = { ...base, id: 'a-none', name: 'Beta Author', focusAreas: ['History'] };

    const result = findCoIndexedAuthors(base, [base, unrelated, peerOneShared, peerTwoShared], 4);
    expect(result.map((entry) => entry.author.id)).toEqual(['a-two', 'a-one']);
    expect(result[0].sharedTopics).toEqual(['nwo', 'Reptilians']);
  });
});
