import { z } from 'zod';

// Runtime validation for user-imported theories. The Theory interface in
// types/models.ts is the type-system contract; this is the wire-format guard.
// Keep these in sync — when bumping DATA_VERSION in data/index.ts, update the
// schemaVersion literal below and add a migration in TheoryImportSchema if the
// shape changed.

export const TheorySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  shortDescription: z.string().min(1),
  category: z.string().min(1),
  dangerLevel: z.string().min(1),
  popularity: z.number().int().min(0).max(100).optional(),
  originYear: z.string().optional(),
  tags: z.array(z.string()),
  imageUrl: z.string().optional(),
  videoUrl: z.string().optional(),
  relatedIds: z.array(z.string()).optional(),
  isUserCreated: z.boolean().optional(),
  lastEdited: z.number().optional(),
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
