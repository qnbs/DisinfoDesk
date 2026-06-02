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
      expect(typeof author!.influenceLevel).toBe('number');
    });

    it('sorts by influence level descending', () => {
      const state = getInitialState();
      const ids = state.entities.ids;
      if (ids.length >= 2) {
        const first = state.entities.entities[ids[0]]!;
        const second = state.entities.entities[ids[1]]!;
        expect(first.influenceLevel).toBeGreaterThanOrEqual(second.influenceLevel);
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
