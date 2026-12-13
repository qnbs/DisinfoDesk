import type { ClaimRelation, SourceItem, SourceProvenance, TheorySource } from '../types';

/**
 * Qualitative evidence posture (#144, #145, #153).
 * Deliberately avoids numerical confidence percentages or domain-wide trust rankings:
 * absence of curated citations never implies falsity, and source count alone never proves consensus.
 */
export type EvidencePosture =
  | 'NO_CURATED_SOURCES'
  | 'COMPETING_EVIDENCE'
  | 'CONVERGENT_EVIDENCE'
  | 'SINGLE_SOURCE'
  | 'CONTEXT_ONLY';

/** Highest evidentiary directness represented in the curated reference set. */
export type EvidenceDirectness =
  | 'PRIMARY_RECORD'
  | 'PEER_REVIEWED'
  | 'SECONDARY_ONLY'
  | 'UNASSESSED';

/** Publisher/origin diversity check to surface single-outlet or circular-citation limits. */
export type SourceIndependence =
  | 'MULTIPLE_INDEPENDENT'
  | 'SINGLE_ORIGIN_LIMIT'
  | 'UNASSESSED';

/** Explicit conditions that would revise the current assessment (#145). */
export type EvidenceUpdateTrigger =
  | 'CURATION_PENDING'
  | 'NEW_PRIMARY_RECORD'
  | 'INDEPENDENT_REPLICATION'
  | 'METHODOLOGICAL_REVIEW';

export type ClaimRelationCounts = Readonly<Record<ClaimRelation, number>>;

export interface EvidenceProfile {
  readonly posture: EvidencePosture;
  readonly directness: EvidenceDirectness;
  readonly independence: SourceIndependence;
  readonly curatedCount: number;
  readonly distinctOriginCount: number;
  readonly relationCounts: ClaimRelationCounts;
  readonly hasContestedSources: boolean;
  readonly hasLimitationNotes: boolean;
  /** Invariant: missing curated references never establish that a claim is false (#145). */
  readonly absenceIsNotFalsity: true;
  readonly updateTriggers: readonly EvidenceUpdateTrigger[];
}

export type ProvenanceBuckets = Readonly<Record<SourceProvenance, readonly SourceItem[]>>;

function countClaimRelations(references: readonly TheorySource[]): ClaimRelationCounts {
  const counts: Record<ClaimRelation, number> = {
    supports: 0,
    refutes: 0,
    contextualizes: 0,
    documents_narrative: 0,
    lead: 0,
  };
  for (const ref of references) {
    const relation: ClaimRelation = ref.claimRelation ?? 'contextualizes';
    counts[relation] += 1;
  }
  return counts;
}

function normalizeOriginKey(source: TheorySource): string {
  if (source.publisher) {
    return source.publisher.trim().toLowerCase();
  }
  try {
    return new URL(source.url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return source.url;
  }
}

function resolveDirectness(references: readonly TheorySource[]): EvidenceDirectness {
  if (references.length === 0) return 'UNASSESSED';
  const hasPrimary = references.some(
    (ref) => ref.kind === 'primary' || ref.kind === 'official' || ref.verificationStatus === 'PRIMARY',
  );
  if (hasPrimary) return 'PRIMARY_RECORD';
  const hasScholarly = references.some((ref) => ref.kind === 'scholarly');
  return hasScholarly ? 'PEER_REVIEWED' : 'SECONDARY_ONLY';
}

function resolveIndependence(
  curatedCount: number,
  distinctOriginCount: number,
): SourceIndependence {
  if (curatedCount === 0) return 'UNASSESSED';
  return distinctOriginCount >= 2 ? 'MULTIPLE_INDEPENDENT' : 'SINGLE_ORIGIN_LIMIT';
}

function hasCompetingFindings(
  curatedCount: number,
  counts: ClaimRelationCounts,
  hasContested: boolean,
): boolean {
  const hasBothDirections = counts.supports > 0 && counts.refutes > 0;
  return hasBothDirections || (hasContested && curatedCount >= 2);
}

function resolvePosture(
  curatedCount: number,
  counts: ClaimRelationCounts,
  hasContested: boolean,
): EvidencePosture {
  if (curatedCount === 0) return 'NO_CURATED_SOURCES';
  if (hasCompetingFindings(curatedCount, counts, hasContested)) return 'COMPETING_EVIDENCE';
  if (curatedCount === 1) return 'SINGLE_SOURCE';
  const hasDirectionalEvidence = counts.supports > 0 || counts.refutes > 0;
  return hasDirectionalEvidence ? 'CONVERGENT_EVIDENCE' : 'CONTEXT_ONLY';
}

function resolveUpdateTriggers(
  posture: EvidencePosture,
  independence: SourceIndependence,
): readonly EvidenceUpdateTrigger[] {
  if (posture === 'NO_CURATED_SOURCES') {
    return ['CURATION_PENDING', 'NEW_PRIMARY_RECORD'];
  }
  if (posture === 'COMPETING_EVIDENCE') {
    return ['INDEPENDENT_REPLICATION', 'METHODOLOGICAL_REVIEW', 'NEW_PRIMARY_RECORD'];
  }
  if (independence === 'SINGLE_ORIGIN_LIMIT') {
    return ['INDEPENDENT_REPLICATION', 'NEW_PRIMARY_RECORD'];
  }
  return ['NEW_PRIMARY_RECORD', 'METHODOLOGICAL_REVIEW'];
}

/**
 * Evaluates a theory's curated bibliography into a qualitative, outcome-open evidence profile.
 * Separates directness, source independence, claim-relative roles, and update triggers without
 * emitting uncalibrated percentages or inferring falsehood from uncurated entries (#144, #145, #153).
 */
export function evaluateTheoryEvidence(
  references: readonly TheorySource[] = [],
): EvidenceProfile {
  const relationCounts = countClaimRelations(references);
  const distinctOrigins = new Set(references.map(normalizeOriginKey));
  const hasContestedSources = references.some((ref) => ref.verificationStatus === 'CONTESTED');
  const hasLimitationNotes = references.some((ref) => Boolean(ref.limitationsDe || ref.limitationsEn));
  const directness = resolveDirectness(references);
  const independence = resolveIndependence(references.length, distinctOrigins.size);
  const posture = resolvePosture(references.length, relationCounts, hasContestedSources);

  return {
    posture,
    directness,
    independence,
    curatedCount: references.length,
    distinctOriginCount: distinctOrigins.size,
    relationCounts,
    hasContestedSources,
    hasLimitationNotes,
    absenceIsNotFalsity: true,
    updateTriggers: resolveUpdateTriggers(posture, independence),
  };
}

/**
 * Partitions runtime/AI SourceItems strictly by provenance (#147, #153) so unverified AI
 * suggestions and app notices are never mixed into curated or retrieved reference lists.
 */
export function partitionSourcesByProvenance(
  sources: readonly SourceItem[] = [],
): ProvenanceBuckets {
  const buckets: Record<SourceProvenance, SourceItem[]> = {
    CURATED: [],
    RETRIEVED: [],
    SUGGESTED: [],
    NOTICE: [],
  };
  for (const item of sources) {
    const key: SourceProvenance = item.provenance ?? 'SUGGESTED';
    buckets[key].push(item);
  }
  return buckets;
}
