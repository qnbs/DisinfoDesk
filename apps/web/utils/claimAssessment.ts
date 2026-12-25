import type { ClaimRelation, ClaimResult, Theory, TheoryClaim, TheoryEntryType, TheorySource } from '../types';

/** Default start value for newly created or unassessed claims (#153, #569). */
export const DEFAULT_CLAIM_RESULT: ClaimResult = 'pending';

/** Shared default when a source omits `claimRelation`: never assumes support or refutation. */
export const DEFAULT_CLAIM_RELATION: ClaimRelation = 'contextualizes';

/** Extracts a normalized hostname without leading `www.`, or null when URL is invalid. */
function normalizeHostname(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return null;
  }
}

function normalizePublisher(publisher?: string): string | null {
  if (!publisher) return null;
  const normalized = publisher.trim().toLowerCase();
  return normalized.length > 0 ? normalized : null;
}

function addIfPresent(set: Set<string>, value: string | null): void {
  if (value) set.add(value);
}

/** Normalizes a source's publisher/origin key. */
export function normalizeOriginKey(source: Pick<TheorySource, 'publisher' | 'url'>): string {
  return normalizePublisher(source.publisher) ?? normalizeHostname(source.url) ?? source.url.trim().toLowerCase();
}

function collectNamedOrigins(
  sources: readonly Pick<TheorySource, 'publisher' | 'url'>[],
): { publishers: Set<string>; hosts: Set<string> } {
  const publishers = new Set<string>();
  const hosts = new Set<string>();
  for (const source of sources) {
    const publisher = normalizePublisher(source.publisher);
    if (!publisher) continue;
    publishers.add(publisher);
    addIfPresent(hosts, normalizeHostname(source.url));
  }
  return { publishers, hosts };
}

function collectUnnamedOnlyOrigins(
  sources: readonly Pick<TheorySource, 'publisher' | 'url'>[],
  namedHosts: ReadonlySet<string>,
): Set<string> {
  const origins = new Set<string>();
  for (const source of sources) {
    if (normalizePublisher(source.publisher)) continue;
    const host = normalizeHostname(source.url);
    if (host !== null && namedHosts.has(host)) continue;
    origins.add(host ?? source.url.trim().toLowerCase());
  }
  return origins;
}

/**
 * Counts distinct publishers/origins across a source list independent of input order.
 * Distinct named publishers on a shared repository (e.g. PMC or National Archives) stay separate,
 * while publisher-less sources on an already-covered hostname never double-count that site.
 */
export function countDistinctPublishers(sources: readonly Pick<TheorySource, 'publisher' | 'url'>[]): number {
  const { publishers, hosts } = collectNamedOrigins(sources);
  const unnamedOnly = collectUnnamedOnlyOrigins(sources, hosts);
  return publishers.size + unnamedOnly.size;
}

function isPrimaryOrOfficial(source: Pick<TheorySource, 'kind' | 'verificationStatus'>): boolean {
  if (source.verificationStatus === 'PRIMARY') return true;
  return source.kind === 'primary' || source.kind === 'official';
}

/** True if at least one source is a primary archival document or official record. */
export function hasPrimaryOrOfficialSource(
  sources: readonly Pick<TheorySource, 'kind' | 'verificationStatus'>[],
): boolean {
  return sources.some(isPrimaryOrOfficial);
}

function isSupportingSource(source: TheorySource): boolean {
  return (source.claimRelation ?? DEFAULT_CLAIM_RELATION) === 'supports';
}

function validateDocumentedClaim(claim: TheoryClaim): string[] {
  const supporting = claim.sources.filter(isSupportingSource);
  const pool = supporting.length > 0 ? supporting : claim.sources;
  const rules: readonly [boolean, string][] = [
    [supporting.length === 0, `${claim.id}: documented claim requires at least one supporting source`],
    [countDistinctPublishers(pool) < 2, `${claim.id}: documented claim requires at least two distinct publishers`],
    [!hasPrimaryOrOfficialSource(pool), `${claim.id}: documented claim requires at least one primary or official source`],
  ];
  return rules.filter(([failed]) => failed).map(([, message]) => message);
}

function hasNonEmptyText(value?: string): boolean {
  return Boolean(value && value.trim().length > 0);
}

function validateUnsupportedClaim(claim: TheoryClaim): string[] {
  const complete = hasNonEmptyText(claim.searchNoteDe) && hasNonEmptyText(claim.searchNoteEn);
  return complete ? [] : [`${claim.id}: unsupported claim must note the search in both German and English`];
}

/**
 * Validates claim-level evidentiary rules from ADR-0013 / #569:
 * - `documented`: at least two distinct publishers AND at least one primary or official supporting source.
 * - `unsupported`: must record what reliable sources were searched (`searchNoteDe` and `searchNoteEn`).
 */
export function validateClaimEvidence(claim: TheoryClaim): string[] {
  if (claim.result === 'documented') return validateDocumentedClaim(claim);
  if (claim.result === 'unsupported') return validateUnsupportedClaim(claim);
  return [];
}

const CORE_REQUIRED_TYPES = new Set<TheoryEntryType>(['documented_case', 'true_core']);

function isDocumentedCoreClaim(claim: TheoryClaim): boolean {
  return claim.role === 'core' && claim.result === 'documented';
}

/**
 * Editorial consistency check between `entryType` and assessed `claims` (#569).
 * `entryType` is editorial, never a numeric score, but must not contradict the claim results.
 */
export function checkEntryTypeConsistency(
  entryType: TheoryEntryType,
  claims: readonly TheoryClaim[],
): string[] {
  const hasDocumentedCore = claims.some(isDocumentedCoreClaim);
  if (CORE_REQUIRED_TYPES.has(entryType) && !hasDocumentedCore) {
    return [`${entryType} requires at least one documented core claim`];
  }
  if (entryType === 'without_evidence' && hasDocumentedCore) {
    return ['without_evidence cannot have a documented core claim'];
  }
  return [];
}

function validateDocumentedHarm(theory: Theory): string[] {
  if (!theory.documentedHarm) {
    return [`${theory.id}: documented_case must include documentedHarm with sources`];
  }
  if (theory.documentedHarm.sources.length === 0) {
    return [`${theory.id}: documentedHarm must cite at least one source`];
  }
  return [];
}

function validateDocumentedCaseRules(theory: Theory): string[] {
  if (theory.entryType !== 'documented_case') return [];
  const dangerIssues = theory.dangerLevel
    ? [`${theory.id}: documented_case must not carry a dangerLevel`]
    : [];
  return [...dangerIssues, ...validateDocumentedHarm(theory)];
}

function findDuplicateClaimIds(theoryId: string, claims: readonly TheoryClaim[]): string[] {
  const seen = new Set<string>();
  const issues: string[] = [];
  for (const claim of claims) {
    if (seen.has(claim.id)) issues.push(`${theoryId}: duplicate claim id "${claim.id}"`);
    seen.add(claim.id);
  }
  return issues;
}

/** Validates an entire theory's Step 6 assessment fields (assessedClaims, entryType, dangerLevel, documentedHarm). */
export function validateTheoryAssessment(theory: Theory): string[] {
  const claims = theory.assessedClaims ?? [];
  const typeIssues = theory.entryType
    ? checkEntryTypeConsistency(theory.entryType, claims).map((msg) => `${theory.id}: ${msg}`)
    : [];
  return [
    ...validateDocumentedCaseRules(theory),
    ...findDuplicateClaimIds(theory.id, claims),
    ...claims.flatMap(validateClaimEvidence),
    ...typeIssues,
  ];
}

function isMatchingClaim(de: TheoryClaim, en: TheoryClaim): boolean {
  return de.id === en.id && de.role === en.role && de.result === en.result;
}

function formatClaimMismatch(id: string, index: number, dc: TheoryClaim, ec: TheoryClaim): string {
  return `${id}: claim[${index}] mismatch (de=${dc.id}/${dc.role}/${dc.result}, en=${ec.id}/${ec.role}/${ec.result})`;
}

function checkClaimListParity(id: string, deClaims: readonly TheoryClaim[], enClaims: readonly TheoryClaim[]): string[] {
  if (deClaims.length !== enClaims.length) {
    return [`${id}: claim count mismatch (de=${deClaims.length}, en=${enClaims.length})`];
  }
  return deClaims.flatMap((dc, index) => {
    const ec = enClaims[index];
    return isMatchingClaim(dc, ec) ? [] : [formatClaimMismatch(id, index, dc, ec)];
  });
}

function checkEntryPairParity(de: Theory, en: Theory): string[] {
  const typeIssues = de.entryType === en.entryType
    ? []
    : [`${de.id}: entryType mismatch (de=${de.entryType ?? 'none'}, en=${en.entryType ?? 'none'})`];
  return [...typeIssues, ...checkClaimListParity(de.id, de.assessedClaims ?? [], en.assessedClaims ?? [])];
}

function checkGermanSideParity(deTheories: readonly Theory[], enById: ReadonlyMap<string, Theory>): string[] {
  return deTheories.flatMap((de) => {
    const en = enById.get(de.id);
    return en ? checkEntryPairParity(de, en) : [`${de.id}: missing English counterpart`];
  });
}

function checkMissingGermanCounterparts(enTheories: readonly Theory[], deIds: ReadonlySet<string>): string[] {
  return enTheories
    .filter((en) => !deIds.has(en.id))
    .map((en) => `${en.id}: missing German counterpart`);
}

/**
 * Verifies that German and English catalog arrays contain the same entries and identical claim IDs,
 * roles, results, and entry types (#569).
 */
export function checkBilingualClaimParity(
  deTheories: readonly Theory[],
  enTheories: readonly Theory[],
): string[] {
  const enById = new Map(enTheories.map((t) => [t.id, t]));
  const deIds = new Set(deTheories.map((t) => t.id));
  return [
    ...checkGermanSideParity(deTheories, enById),
    ...checkMissingGermanCounterparts(enTheories, deIds),
  ];
}
