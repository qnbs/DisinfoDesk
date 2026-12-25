import type {
  ClaimRelation,
  ClaimResult,
  ClaimRole,
  SourceItem,
  SourceProvenance,
  TheoryClaim,
  TheorySource,
} from '../types';
import {
  DEFAULT_CLAIM_RELATION,
  countDistinctPublishers,
  hasPrimaryOrOfficialSource,
} from './claimAssessment';

/**
 * Qualitative, directional evidence posture (#144, #145, #153, #569).
 * Deliberately avoids numerical confidence percentages or domain-wide trust rankings:
 * direction is always explicit, absence of curated citations never implies falsity,
 * and entries with assessed claims evaluate each claim independently.
 */
export type EvidencePosture =
  | 'NO_CURATED_SOURCES'
  | 'COMPETING_EVIDENCE'
  | 'CONVERGENT_SUPPORT'
  | 'CONVERGENT_REFUTATION'
  | 'SINGLE_SUPPORT'
  | 'SINGLE_REFUTATION'
  | 'CONTEXT_ONLY'
  | 'SEPARATED_BY_CLAIM';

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

export interface ClaimEvidenceSummary {
  readonly claimId: string;
  readonly role: ClaimRole;
  readonly result: ClaimResult;
  readonly profile: EvidenceProfile;
}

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
  readonly claimProfiles: readonly ClaimEvidenceSummary[];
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
    const relation: ClaimRelation = ref.claimRelation ?? DEFAULT_CLAIM_RELATION;
    counts[relation] += 1;
  }
  return counts;
}

function resolveDirectness(references: readonly TheorySource[]): EvidenceDirectness {
  if (references.length === 0) return 'UNASSESSED';
  if (hasPrimaryOrOfficialSource(references)) return 'PRIMARY_RECORD';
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

function resolveDirectionalPosture(counts: ClaimRelationCounts): EvidencePosture {
  if (counts.supports >= 2) return 'CONVERGENT_SUPPORT';
  if (counts.refutes >= 2) return 'CONVERGENT_REFUTATION';
  if (counts.supports === 1) return 'SINGLE_SUPPORT';
  if (counts.refutes === 1) return 'SINGLE_REFUTATION';
  return 'CONTEXT_ONLY';
}

function resolvePosture(
  curatedCount: number,
  counts: ClaimRelationCounts,
  hasContested: boolean,
): EvidencePosture {
  if (curatedCount === 0) return 'NO_CURATED_SOURCES';
  if (hasCompetingFindings(curatedCount, counts, hasContested)) return 'COMPETING_EVIDENCE';
  return resolveDirectionalPosture(counts);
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

/** Normalizes scheme and host (case-insensitive) while preserving case-sensitive path/query. */
function normalizeUrlKey(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    return `${parsed.protocol.toLowerCase()}//${parsed.host.toLowerCase()}${parsed.pathname}${parsed.search}`;
  } catch {
    return trimmed;
  }
}

function deduplicateSourcesByKey(
  sources: readonly TheorySource[],
  keyOf: (source: TheorySource) => string,
): TheorySource[] {
  const seen = new Set<string>();
  const unique: TheorySource[] = [];
  for (const source of sources) {
    const key = keyOf(source);
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(source);
    }
  }
  return unique;
}

function buildSourceProfile(
  references: readonly TheorySource[],
  claimProfiles: readonly ClaimEvidenceSummary[],
  postureOverride?: EvidencePosture,
  relationSources: readonly TheorySource[] = references,
): EvidenceProfile {
  const relationCounts = countClaimRelations(relationSources);
  const distinctOriginCount = countDistinctPublishers(references);
  const hasContestedSources = references.some((ref) => ref.verificationStatus === 'CONTESTED');
  const hasLimitationNotes = references.some((ref) => Boolean(ref.limitationsDe || ref.limitationsEn));
  const directness = resolveDirectness(references);
  const independence = resolveIndependence(references.length, distinctOriginCount);
  const posture = postureOverride ?? resolvePosture(references.length, relationCounts, hasContestedSources);

  return {
    posture,
    directness,
    independence,
    curatedCount: references.length,
    distinctOriginCount,
    relationCounts,
    hasContestedSources,
    hasLimitationNotes,
    absenceIsNotFalsity: true,
    updateTriggers: resolveUpdateTriggers(posture, independence),
    claimProfiles,
  };
}

/**
 * Evaluates a single assessed claim's sources independently (#569) so a documented core claim
 * and a refuted embellishment on the same entry never collapse into competing findings.
 */
export function evaluateClaimEvidence(claim: TheoryClaim): ClaimEvidenceSummary {
  return {
    claimId: claim.id,
    role: claim.role,
    result: claim.result,
    profile: buildSourceProfile(claim.sources, []),
  };
}

/**
 * Evaluates a theory's curated bibliography (and optional per-claim assessments) into a
 * qualitative, directional, outcome-open evidence profile (#144, #145, #153, #569).
 */
export function evaluateTheoryEvidence(
  references: readonly TheorySource[] = [],
  assessedClaims?: readonly TheoryClaim[],
): EvidenceProfile {
  if (!assessedClaims || assessedClaims.length === 0) {
    return buildSourceProfile(references, []);
  }
  const claimProfiles = assessedClaims.map(evaluateClaimEvidence);
  const allSources = [
    ...references,
    ...assessedClaims.flatMap((claim) => claim.sources),
  ];
  const uniqueUrls = deduplicateSourcesByKey(allSources, (s) => normalizeUrlKey(s.url));
  const uniqueUrlRelations = deduplicateSourcesByKey(
    allSources,
    (s) => `${normalizeUrlKey(s.url)}::${s.claimRelation ?? DEFAULT_CLAIM_RELATION}`,
  );
  const postureOverride: EvidencePosture = uniqueUrls.length > 0 ? 'SEPARATED_BY_CLAIM' : 'NO_CURATED_SOURCES';
  return buildSourceProfile(uniqueUrls, claimProfiles, postureOverride, uniqueUrlRelations);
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
