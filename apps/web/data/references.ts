import type { Theory, TheorySource } from '../types';
import { esotericReferences } from './references/esoteric';
import { geopoliticsReferences } from './references/geopolitics';
import { historicalReferences } from './references/historical';
import { modernMythsReferences } from './references/modernMyths';
import { pseudoscienceReferences } from './references/pseudoscience';
import type { CatalogReferences } from './references/types';

/**
 * Sources for entries of the catalog (#368, #400). Every source was opened and read on the day in `checkedOn`,
 * and its note states only what the source itself reports. Titles stay as published. Sources that could not be
 * read (paywalls, blocked pages, HTTP errors) are omitted regardless of prominence.
 */
export const CATALOG_REFERENCES: CatalogReferences = {
  ...pseudoscienceReferences,
  ...modernMythsReferences,
  ...historicalReferences,
  ...geopoliticsReferences,
  ...esotericReferences,
};

/** The sources of an entry: its own, or those of the catalog. */
export const sourcesOf = ({ id, references }: Theory): readonly TheorySource[] => references ?? CATALOG_REFERENCES[id] ?? [];
