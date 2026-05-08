/**
 * Theories persist migration: v4 → v5.
 *
 * Schema-additive: every change is non-destructive. Old fields are kept; new
 * fields are stamped onto each entity so the v2 codepaths (UI, Editor, Zod)
 * have a uniform shape to work with.
 *
 * Specifically:
 *   - schemaVersion: 1   (not 2 — entries are still legacy until enriched in Phase 2)
 *   - lastUpdated: <migration timestamp>
 *   - relatedTheories: derived from legacy relatedIds[] as SIBLING links with weight 50.
 *     relatedIds is preserved for read-compat in code paths not yet ported.
 *
 * Ref: docs/CONTENT_SCHEMA.md → "Migration v4 → v5".
 */
import type { Theory, RelatedTheoryLink } from '../../types';

interface EntityState<T> {
  ids: string[];
  entities: Record<string, T | undefined>;
}

interface TheoriesPersistedV4 {
  favorites?: string[];
  entitiesDe?: EntityState<Theory>;
  entitiesEn?: EntityState<Theory>;
  // any other persisted keys pass through untouched
  [key: string]: unknown;
}

const MIGRATION_TIMESTAMP_FIELD = 'lastUpdated';

function migrateRelatedIdsToRelatedTheories(relatedIds: string[] | undefined): RelatedTheoryLink[] {
  if (!relatedIds || !relatedIds.length) return [];
  const seen = new Set<string>();
  const out: RelatedTheoryLink[] = [];
  for (const id of relatedIds) {
    if (typeof id !== 'string' || !id || seen.has(id)) continue;
    seen.add(id);
    out.push({ id, relation: 'SIBLING', weight: 50 });
  }
  return out;
}

function migrateEntity(entity: Theory, now: number): Theory {
  // Already at v2: leave fully alone (Phase 2-enriched entries take precedence over migration defaults).
  if (entity.schemaVersion === 2) return entity;

  const next: Theory = { ...entity, schemaVersion: 1 };

  if (next[MIGRATION_TIMESTAMP_FIELD] === undefined) {
    next.lastUpdated = now;
  }

  // Only synthesize relatedTheories if not already populated (Phase 2 may have set them).
  if (!next.relatedTheories || next.relatedTheories.length === 0) {
    const synthesized = migrateRelatedIdsToRelatedTheories(next.relatedIds);
    if (synthesized.length > 0) next.relatedTheories = synthesized;
  }

  return next;
}

function migrateEntityState(state: EntityState<Theory> | undefined, now: number): EntityState<Theory> | undefined {
  if (!state || !state.entities) return state;
  const nextEntities: Record<string, Theory | undefined> = {};
  for (const id of Object.keys(state.entities)) {
    const entity = state.entities[id];
    nextEntities[id] = entity ? migrateEntity(entity, now) : entity;
  }
  return { ...state, entities: nextEntities };
}

export function migrateV4ToV5(state: TheoriesPersistedV4 | undefined): TheoriesPersistedV4 | undefined {
  if (!state) return state;
  const now = Date.now();
  return {
    ...state,
    entitiesDe: migrateEntityState(state.entitiesDe, now),
    entitiesEn: migrateEntityState(state.entitiesEn, now),
  };
}

// Exported for tests
export const __testing = { migrateEntity, migrateRelatedIdsToRelatedTheories };
