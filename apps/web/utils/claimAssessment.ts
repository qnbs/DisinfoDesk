import type { ClaimResult, Theory, TheoryClaim, TheoryEntryType, TheorySource } from '../types';

/** Default start value for newly created or unassessed claims (#153, #569). */
export const DEFAULT_CLAIM_RESULT: ClaimResult = 'pending';

/** Extracts a normalized hostname without leading `www.`, or null when URL is invalid. */
function normalizeHostname(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return null;
  }
}

/** Normalizes a source's publisher/origin key. */
export function normalizeOriginKey(source: Pick<TheorySource, 'publisher' | 'url'>): string {
  const pub = source.publisher?.trim().toLowerCase();
  if (pub) return pub;
  return normalizeHostname(source.url) ?? source.url.trim().toLowerCase();
}

/**
 * Counts distinct publishers/origins across a source list.
 * Deduplicates sources that share either the same normalized hostname OR the same normalized publisher
 * so missing publisher metadata on one URL from the same site can never double-count one outlet.
 */
export function countDistinctPublishers(sources: readonly Pick<TheorySource, 'publisher' | 'url'>[]): number {
  const seenHosts = new Set<string>();
  const seenPublishers = new Set<string>();
  let distinct = 0;

  for (const source of sources) {
    const host = normalizeHostname(source.url);
    const pub = source.publisher?.trim().toLowerCase() || null;
    const duplicate = (host !== null && seenHosts.has(host)) || (pub !== null && seenPublishers.has(pub));
    if (!duplicate) distinct += 1;
    if (host) seenHosts.add(host);
    if (pub) seenPublishers.add(pub);
  }
  return distinct;
}

/** True if at least one source is a primary archival document or official record. */
export function hasPrimaryOrOfficialSource(
  sources: readonly Pick<TheorySource, 'kind' | 'verificationStatus'>[],
): boolean {
  return sources.some(
    (source) => source.kind === 'primary' || source.kind === 'official' || source.verificationStatus === 'PRIMARY',
  );
}

function validateDocumentedClaim(claim: TheoryClaim): string[] {
  const supporting = claim.sources.filter((s) => (s.claimRelation ?? 'supports') === 'supports');
  const pool = supporting.length > 0 ? supporting : claim.sources;
  const issues: string[] = [];
  if (supporting.length === 0) issues.push(`${claim.id}: documented claim requires at least one supporting source`);
  if (countDistinctPublishers(pool) < 2) issues.push(`${claim.id}: documented claim requires at least two distinct publishers`);
  if (!hasPrimaryOrOfficialSource(pool)) issues.push(`${claim.id}: documented claim requires at least one primary or official source`);
  return issues;
}

function validateUnsupportedClaim(claim: TheoryClaim): string[] {
  const hasBoth = Boolean(claim.searchNoteDe?.trim() && claim.searchNoteEn?.trim());
  return hasBoth ? [] : [`${claim.id}: unsupported claim must note the search in both German and English`];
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

/**
 * Editorial consistency check between `entryType` and assessed `claims` (#569).
 * `entryType` is editorial, never a numeric score, but must not contradict the claim results.
 */
export function checkEntryTypeConsistency(
  entryType: TheoryEntryType,
  claims: readonly TheoryClaim[],
): string[] {
  const hasDocumentedCore = claims.some((c) => c.role === 'core' && c.result === 'documented');
  if (entryType === 'documented_case' && !hasDocumentedCore) {
    return ['documented_case requires at least one documented core claim'];
  }
  if (entryType === 'true_core' && !hasDocumentedCore) {
    return ['true_core requires at least one documented core claim'];
  }
  if (entryType === 'without_evidence' && hasDocumentedCore) {
    return ['without_evidence cannot have a documented core claim'];
  }
  return [];
}

function validateDocumentedCaseRules(theory: Theory): string[] {
  if (theory.entryType !== 'documented_case') return [];
  const issues: string[] = [];
  if (theory.dangerLevel) issues.push(`${theory.id}: documented_case must not carry a dangerLevel`);
  if (!theory.documentedHarm) {
    issues.push(`${theory.id}: documented_case must include documentedHarm with sources`);
  } else if (theory.documentedHarm.sources.length === 0) {
    issues.push(`${theory.id}: documentedHarm must cite at least one source`);
  }
  return issues;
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
  const issues: string[] = [
    ...validateDocumentedCaseRules(theory),
    ...findDuplicateClaimIds(theory.id, claims),
    ...claims.flatMap(validateClaimEvidence),
  ];
  if (theory.entryType) {
    issues.push(...checkEntryTypeConsistency(theory.entryType, claims).map((msg) => `${theory.id}: ${msg}`));
  }
  return issues;
}

function isMatchingClaim(de: TheoryClaim, en: TheoryClaim): boolean {
  return de.id === en.id && de.role === en.role && de.result === en.result;
}

function checkClaimListParity(id: string, deClaims: readonly TheoryClaim[], enClaims: readonly TheoryClaim[]): string[] {
  if (deClaims.length !== enClaims.length) {
    return [`${id}: claim count mismatch (de=${deClaims.length}, en=${enClaims.length})`];
  }
  return deClaims.flatMap((dc, index) => {
    const ec = enClaims[index];
    return isMatchingClaim(dc, ec)
      ? []
      : [`${id}: claim[${index}] mismatch (de=${dc.id}/${dc.role}/${dc.result}, en=${ec.id}/${ec.role}/${ec.result})`];
  });
}

function checkEntryPairParity(de: Theory, en: Theory): string[] {
  const issues: string[] = [];
  if (de.entryType !== en.entryType) {
    issues.push(`${de.id}: entryType mismatch (de=${de.entryType ?? 'none'}, en=${en.entryType ?? 'none'})`);
  }
  return [...issues, ...checkClaimListParity(de.id, de.assessedClaims ?? [], en.assessedClaims ?? [])];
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
  const issues: string[] = [];

  for (const de of deTheories) {
    const en = enById.get(de.id);
    issues.push(...(en ? checkEntryPairParity(de, en) : [`${de.id}: missing English counterpart`]));
  }
  for (const en of enTheories) {
    if (!deIds.has(en.id)) issues.push(`${en.id}: missing German counterpart`);
  }
  return issues;
}
