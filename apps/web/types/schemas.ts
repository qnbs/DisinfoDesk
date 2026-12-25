import { z } from 'zod';
import { CLAIM_RESULTS, CLAIM_ROLES, ENTRY_TYPES } from './models';
import { validateClaimEvidence, validateTheoryAssessment } from '../utils/claimAssessment';

// Runtime validation for user-imported theories. The Theory interface in
// types/models.ts is the type-system contract; this is the wire-format guard.
// Keep these in sync — when bumping DATA_VERSION in data/index.ts, update the
// schemaVersion literal below and add a migration in TheoryImportSchema if the
// shape changed.

const ImportTheorySourceSchema = z.object({
  url: z.string().url(),
  titleDe: z.string().min(1),
  titleEn: z.string().min(1),
  publisher: z.string().optional(),
  publishedYear: z.number().int().optional(),
  verificationStatus: z.enum(['VERIFIED', 'CONTESTED', 'DEBUNKED', 'PRIMARY', 'ARCHIVED']),
  archiveUrl: z.string().url().optional(),
  kind: z.enum(['primary', 'official', 'scholarly', 'journalism', 'reference']).optional(),
  claimRelation: z.enum(['supports', 'refutes', 'contextualizes', 'documents_narrative', 'lead']).optional(),
  claimScopeDe: z.string().optional(),
  claimScopeEn: z.string().optional(),
  authors: z.string().optional(),
  doi: z.string().optional(),
  noteDe: z.string().optional(),
  noteEn: z.string().optional(),
  limitationsDe: z.string().optional(),
  limitationsEn: z.string().optional(),
  checkedOn: z.string().optional(),
});

const ImportTheoryClaimSchema = z.object({
  id: z.string().min(1),
  textDe: z.string().min(1),
  textEn: z.string().min(1),
  role: z.enum(CLAIM_ROLES),
  result: z.enum(CLAIM_RESULTS).default('pending'),
  sources: z.array(ImportTheorySourceSchema).default([]),
  reasonDe: z.string().min(1),
  reasonEn: z.string().min(1),
  checkedOn: z.string().optional(),
  wouldChangeDe: z.string().min(1),
  wouldChangeEn: z.string().min(1),
  searchNoteDe: z.string().trim().min(1).optional(),
  searchNoteEn: z.string().trim().min(1).optional(),
}).superRefine((claim, ctx) => {
  for (const message of validateClaimEvidence(claim)) {
    ctx.addIssue({ code: 'custom', message });
  }
});

const ImportDocumentedHarmSchema = z.object({
  harmedDe: z.string().min(1),
  harmedEn: z.string().min(1),
  responsibleDe: z.string().min(1),
  responsibleEn: z.string().min(1),
  outcomeDe: z.string().min(1),
  outcomeEn: z.string().min(1),
  sources: z.array(ImportTheorySourceSchema).min(1),
});

export const TheorySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  shortDescription: z.string().min(1),
  category: z.string().min(1),
  dangerLevel: z.string().min(1).optional(),
  popularity: z.number().int().min(0).max(100).optional(),
  originYear: z.string().optional(),
  tags: z.array(z.string()),
  imageUrl: z.string().optional(),
  relatedIds: z.array(z.string()).optional(),
  isUserCreated: z.boolean().optional(),
  lastEdited: z.number().optional(),
  entryType: z.enum(ENTRY_TYPES).optional(),
  assessedClaims: z.array(ImportTheoryClaimSchema).min(2).max(6).optional(),
  documentedHarm: ImportDocumentedHarmSchema.optional(),
}).superRefine((theory, ctx) => {
  for (const message of validateTheoryAssessment(theory)) {
    ctx.addIssue({ code: 'custom', message });
  }
});

export type TheorySchemaT = z.infer<typeof TheorySchema>;

// schemaVersion is optional to remain backward-compatible with v1 exports
// (which had no version field). Reject only on actual shape mismatch.
export const TheoryImportSchema = z.object({
  schemaVersion: z.string().optional(),
  de: z.array(TheorySchema).optional(),
  en: z.array(TheorySchema).optional(),
}).refine(
  d => (d.de && d.de.length > 0) || (d.en && d.en.length > 0),
  { message: 'Import must contain at least one theory under "de" or "en".' }
);

export type TheoryImportT = z.infer<typeof TheoryImportSchema>;
