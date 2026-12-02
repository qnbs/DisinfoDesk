import { describe, it, expect } from 'vitest';
import authorsReducer, {
  selectAllAuthors,
  selectAuthorById,
} from '../../store/slices/authorsSlice';

const getInitialState = () => authorsReducer(undefined, { type: '@@INIT' });

describe('authorsSlice', () => {
  describe('initial state', () => {
    it('loads authors from static data', () => {
      const state = getInitialState();
      expect(state.entities.ids.length).toBeGreaterThan(0);
    });

    it('authors have required fields', () => {
      const state = getInitialState();
      const firstId = state.entities.ids[0];
      const author = state.entities.entities[firstId];
      expect(author).toBeTruthy();
      expect(author!.id).toBeTruthy();
      expect(author!.name).toBeTruthy();
    });

    it('lists people by name, not by a score', () => {
      const names = selectAllAuthors({ authors: getInitialState() }).map(({ name }) => name);
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    });

    // Owner decisions D-6 and #139: a living person is shown only with a profile checked against at least two sources
    // on different sites; everyone else shown has a recorded year of death.
    it('shows the dead with their year of death, and living people only with a checked profile', () => {
      const shown = selectAllAuthors({ authors: getInitialState() });
      expect(shown.length).toBeGreaterThan(0);
      for (const { name, lifespan, sources = [], checkedOn } of shown) {
        if (/\d{3,4}\s*[–-]\s*\d{3,4}/.test(lifespan)) continue;
        expect(lifespan, name).toMatch(/^\d{4}–$/);
        expect(checkedOn, name).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(new Set(sources.map(({ url }) => new URL(url).hostname)).size, name).toBeGreaterThanOrEqual(2);
      }
    });

    it('keeps the hidden profiles, with stable ids, out of the app', async () => {
      const { UNREVIEWED_AUTHORS, RETIRED_AUTHOR_IDS } = await import('../../data/authors.unreviewed');
      const shownIds = selectAllAuthors({ authors: getInitialState() }).map(({ id }) => id);
      const unreviewedIds = UNREVIEWED_AUTHORS.map(({ id }) => id);
      const ids = [...shownIds, ...unreviewedIds, ...RETIRED_AUTHOR_IDS];
      expect(new Set(ids).size).toBe(70);
      for (const retiredId of RETIRED_AUTHOR_IDS) {
        expect(shownIds).not.toContain(retiredId);
        expect(unreviewedIds).not.toContain(retiredId);
      }
      const modules = import.meta.glob(['../../**/*.{ts,tsx}', '!../../**/{node_modules,dist*,__tests__,e2e}/**'], {
        query: '?raw', import: 'default', eager: true,
      }) as Record<string, string>;
      // Any quoted module path: static and dynamic imports, re-exports, globs.
      const importers = Object.entries(modules).filter(([, code]) => /['"`][^'"`\n]*authors\.unreviewed(\.ts)?['"`]/.test(code));
      expect(importers.map(([path]) => path)).toEqual([]);
    });

    // Anything beyond these fields was once generated from templates (#162).
    it('contains only entered facts about people', () => {
      const allowed = [
        'id', 'name', 'lifespan', 'nationality', 'imagePlaceholder', 'bioDe', 'bioEn', 'focusAreas', 'keyWorks',
        'disclaimerDe', 'disclaimerEn', 'imageUrl', 'sources', 'checkedOn',
      ];
      for (const author of selectAllAuthors({ authors: getInitialState() })) {
        expect(Object.keys(author).filter((key) => !allowed.includes(key)), author.name).toEqual([]);
      }
    });
  });

  describe('selectors', () => {
    it('selectAllAuthors returns all loaded authors', () => {
      const state = { authors: getInitialState() };
      const authors = selectAllAuthors(state);
      expect(authors.length).toBe(state.authors.entities.ids.length);
    });

    it('selectAuthorById returns a specific author', () => {
      const state = { authors: getInitialState() };
      const firstId = state.authors.entities.ids[0] as string;
      const author = selectAuthorById(state, firstId);
      expect(author?.id).toBe(firstId);
    });

    it('selectAuthorById returns undefined for unknown id', () => {
      const state = { authors: getInitialState() };
      expect(selectAuthorById(state, '__missing__')).toBeUndefined();
    });
  });
});
