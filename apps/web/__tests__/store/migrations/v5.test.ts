import { describe, it, expect } from 'vitest';
import { migrateV4ToV5, __testing } from '../../../store/migrations/v5';
import type { Theory } from '../../../types';

const { migrateEntity, migrateRelatedIdsToRelatedTheories } = __testing;

const baseTheory: Theory = {
  id: 't1',
  title: 'Test',
  shortDescription: 'desc',
  category: 'Geopolitik',
  dangerLevel: 'Bedenklich',
  popularity: 50,
  tags: ['a'],
};

describe('migrations / v5', () => {
  describe('migrateRelatedIdsToRelatedTheories', () => {
    it('returns empty array for undefined / empty input', () => {
      expect(migrateRelatedIdsToRelatedTheories(undefined)).toEqual([]);
      expect(migrateRelatedIdsToRelatedTheories([])).toEqual([]);
    });

    it('maps each id to a SIBLING link with weight 50', () => {
      const out = migrateRelatedIdsToRelatedTheories(['a', 'b']);
      expect(out).toEqual([
        { id: 'a', relation: 'SIBLING', weight: 50 },
        { id: 'b', relation: 'SIBLING', weight: 50 },
      ]);
    });

    it('deduplicates and skips empty / non-string ids', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const out = migrateRelatedIdsToRelatedTheories(['a', 'a', '', null as any, 'b']);
      expect(out).toEqual([
        { id: 'a', relation: 'SIBLING', weight: 50 },
        { id: 'b', relation: 'SIBLING', weight: 50 },
      ]);
    });
  });

  describe('migrateEntity', () => {
    it('stamps schemaVersion 1 + lastUpdated on legacy entries', () => {
      const before = Date.now();
      const out = migrateEntity({ ...baseTheory, relatedIds: [] }, before);
      expect(out.schemaVersion).toBe(1);
      expect(out.lastUpdated).toBe(before);
    });

    it('synthesizes relatedTheories from relatedIds', () => {
      const out = migrateEntity({ ...baseTheory, relatedIds: ['t2', 't3'] }, 0);
      expect(out.relatedTheories).toEqual([
        { id: 't2', relation: 'SIBLING', weight: 50 },
        { id: 't3', relation: 'SIBLING', weight: 50 },
      ]);
      expect(out.relatedIds).toEqual(['t2', 't3']);
    });

    it('preserves existing relatedTheories without overwriting', () => {
      const out = migrateEntity(
        {
          ...baseTheory,
          relatedIds: ['t2'],
          relatedTheories: [{ id: 't9', relation: 'CONTRADICTS', weight: 80 }],
        },
        0,
      );
      expect(out.relatedTheories).toEqual([
        { id: 't9', relation: 'CONTRADICTS', weight: 80 },
      ]);
    });

    it('leaves schemaVersion 2 entries fully alone', () => {
      const v2: Theory = {
        ...baseTheory,
        schemaVersion: 2,
        lastUpdated: 12345,
        harmLevel: 'COMMUNITY',
        relatedTheories: [{ id: 't9', relation: 'EVOLVED_FROM', weight: 70 }],
      };
      const out = migrateEntity(v2, 99999);
      expect(out).toBe(v2); // identity — no copy
    });
  });

  describe('migrateV4ToV5 (top-level)', () => {
    it('returns state unchanged when undefined', () => {
      expect(migrateV4ToV5(undefined)).toBeUndefined();
    });

    it('migrates entries in entitiesDe and entitiesEn', () => {
      const state = {
        favorites: ['t1'],
        entitiesDe: {
          ids: ['t1', 't2'],
          entities: {
            t1: { ...baseTheory, id: 't1', relatedIds: ['t2'] },
            t2: { ...baseTheory, id: 't2' },
          },
        },
        entitiesEn: {
          ids: ['t1'],
          entities: {
            t1: { ...baseTheory, id: 't1', title: 'Test EN' },
          },
        },
      };
      const out = migrateV4ToV5(state)!;
      expect(out.entitiesDe!.entities.t1!.schemaVersion).toBe(1);
      expect(out.entitiesDe!.entities.t1!.relatedTheories).toEqual([
        { id: 't2', relation: 'SIBLING', weight: 50 },
      ]);
      expect(out.entitiesDe!.entities.t2!.schemaVersion).toBe(1);
      expect(out.entitiesEn!.entities.t1!.schemaVersion).toBe(1);
      // favorites pass through untouched
      expect(out.favorites).toEqual(['t1']);
    });

    it('handles entities with undefined values defensively', () => {
      const state = {
        entitiesDe: { ids: ['t1'], entities: { t1: undefined } },
      };
      const out = migrateV4ToV5(state)!;
      expect(out.entitiesDe!.entities.t1).toBeUndefined();
    });

    it('preserves arbitrary extra persisted keys (e.g. _persist)', () => {
      const state = {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        _persist: { version: 4, rehydrated: false } as any,
        entitiesDe: { ids: [], entities: {} },
      };
      const out = migrateV4ToV5(state)!;
      expect(out._persist).toEqual({ version: 4, rehydrated: false });
    });
  });
});
