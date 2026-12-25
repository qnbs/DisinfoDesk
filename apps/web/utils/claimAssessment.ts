import type { ClaimResult, Theory, TheoryClaim, TheoryEntryType, TheorySource } from '../types';

/** Default start value for newly created or unassessed claims (#153, #569). */
export const DEFAULT_CLAIM_RESULT: ClaimResult = 'pending';

/** Normalizes a source's publisher/origin so distinct publishers can be counted reliably. */
export function normalizeOriginKey(source: Pick<TheorySource, 'publisher' | 'url'>): string {
  if (source.publisher && source.publisher.trim().length > 0) {
    return source.publisher.trim().toLowerCase();
  }
  try {
    return new URL(source.url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return source.url.trim().toLowerCase();
  }
}

/** Counts distinct publishers/origins across a source list. */
export function countDistinctPublishers(sources: readonly Pick<TheorySource, 'publisher' | 'url'>[]): number {
  return new Set(sources.map(normalizeOriginKey)).size;
}

/** True if at least one source is a primary archival document or official record. */
export function hasPrimaryOrOfficialSource(sources: readonly Pick<TheorySource, 'kind' | 'verificationStatus'>[]): boolean {
  return sources.some(
    (source) => source.kind === 'primary' || source.kind === 'official' || source.verificationStatus === 'PRIMARY',
  );
}

/**
 * Validates claim-level evidentiary rules from ADR-0013 / #569:
 * - `documented`: at least two distinct publishers AND at least one primary or official source, with supporting evidence.
 * - `unsupported`: must record what reliable sources were searched (`searchNoteDe` and `searchNoteEn`).
 */
export function validateClaimEvidence(claim: TheoryClaim): string[] {
  const issues: string[] = [];

  if (claim.result === 'documented') {
    const supporting = claim.sources.filter((s) => (s.claimRelation ?? 'supports') === 'supports');
    const pool = supporting.length > 0 ? supporting : claim.sources;
    if (supporting.length === 0) {
      issues.push(`${claim.id}: documented claim requires at least one supporting source`);
    }
    if (countDistinctPublishers(pool) < 2) {
      issues.push(`${claim.id}: documented claim requires at least two distinct publishers`);
    }
    if (!hasPrimaryOrOfficialSource(pool)) {
      issues.push(`${claim.id}: documented claim requires at least one primary or official source`);
    }
  }

  if (claim.result === 'unsupported') {
    if (!claim.searchNoteDe?.trim() || !claim.searchNoteEn?.trim()) {
      issues.push(`${claim.id}: unsupported claim must note the search in both German and English`);
    }
  }

  return issues;
}

/**
 * Editorial consistency check between `entryType` and assessed `claims` (#569).
 * `entryType` is editorial, never a numeric score, but must not contradict the claim results.
 */
export function checkEntryTypeConsistency(
  entryType: TheoryEntryType,
  claims: readonly TheoryClaim[],
): string[] {
  const issues: string[] = [];
  if (claims.length === 0) return issues;

  const coreClaims = claims.filter((c) => c.role === 'core');
  const hasDocumentedCore = coreClaims.some((c) => c.result === 'documented');

  if (entryType === 'documented_case' && !hasDocumentedCore) {
    issues.push('documented_case requires at least one documented core claim');
  }
  if (entryType === 'true_core' && !hasDocumentedCore) {
    issues.push('true_core requires at least one documented core claim');
  }
  if (entryType === 'without_evidence' && hasDocumentedCore) {
    issues.push('without_evidence cannot have a documented core claim');
  }

  return issues;
}

/** Validates an entire theory's Step 6 assessment fields (claims, entryType, dangerLevel, documentedHarm). */
export function validateTheoryAssessment(theory: Theory): string[] {
  const issues: string[] = [];

  if (theory.entryType === 'documented_case') {
    if (theory.dangerLevel) {
      issues.push(`${theory.id}: documented_case must not carry a dangerLevel`);
    }
    if (!theory.documentedHarm) {
      issues.push(`${theory.id}: documented_case must include documentedHarm with sources`);
    } else if (theory.documentedHarm.sources.length === 0) {
      issues.push(`${theory.id}: documentedHarm must cite at least one source`);
    }
  }

  if (theory.assessedClaims) {
    const seen = new Set<string>();
    for (const claim of theory.assessedClaims) {
      if (seen.has(claim.id)) {
        issues.push(`${theory.id}: duplicate claim id "${claim.id}"`);
      }
      seen.add(claim.id);
      issues.push(...validateClaimEvidence(claim));
    }
    if (theory.entryType) {
      issues.push(
        ...checkEntryTypeConsistency(theory.entryType, theory.assessedClaims).map((msg) => `${theory.id}: ${msg}`),
      );
    }
  }

  return issues;
}

/**
 * Verifies that German and English catalog arrays carry identical claim IDs, roles, results, and entry types (#569).
 */
export function checkBilingualClaimParity(
  deTheories: readonly Theory[],
  enTheories: readonly Theory[],
): string[] {
  const issues: string[] = [];
  const enById = new Map(enTheories.map((t) => [t.id, t]));

  for (const de of deTheories) {
    const en = enById.get(de.id);
    if (!en) continue;

    if (de.entryType !== en.entryType) {
      issues.push(`${de.id}: entryType mismatch (de=${de.entryType ?? 'none'}, en=${en.entryType ?? 'none'})`);
    }

    const deClaims = de.assessedClaims ?? [];
    const enClaims = en.assessedClaims ?? [];
    if (deClaims.length !== enClaims.length) {
      issues.push(`${de.id}: claim count mismatch (de=${deClaims.length}, en=${enClaims.length})`);
      continue;
    }

    for (let i = 0; i < deClaims.length; i += 1) {
      const dc = deClaims[i];
      const ec = enClaims[i];
      if (dc.id !== ec.id || dc.role !== ec.role || dc.result !== ec.result) {
        issues.push(
          `${de.id}: claim[${i}] mismatch (de=${dc.id}/${dc.role}/${dc.result}, en=${ec.id}/${ec.role}/${ec.result})`,
        );
      }
    }
  }

  return issues;
}
