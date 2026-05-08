
import { Theory } from '../types';
import { HISTORICAL_THEORIES_DE, HISTORICAL_THEORIES_EN } from './historical';
import { MODERN_MYTHS_THEORIES_DE, MODERN_MYTHS_THEORIES_EN } from './modern_myths';
import { PSEUDOSCIENCE_THEORIES_DE, PSEUDOSCIENCE_THEORIES_EN } from './pseudoscience';
import { GEOPOLITICS_THEORIES_DE, GEOPOLITICS_THEORIES_EN } from './geopolitics';
import { ESOTERIC_THEORIES_DE, ESOTERIC_THEORIES_EN } from './esoteric';

export const THEORIES_DE: Theory[] = [
    ...HISTORICAL_THEORIES_DE,
    ...MODERN_MYTHS_THEORIES_DE,
    ...PSEUDOSCIENCE_THEORIES_DE,
    ...GEOPOLITICS_THEORIES_DE,
    ...ESOTERIC_THEORIES_DE,
];

export const THEORIES_EN: Theory[] = [
    ...HISTORICAL_THEORIES_EN,
    ...MODERN_MYTHS_THEORIES_EN,
    ...PSEUDOSCIENCE_THEORIES_EN,
    ...GEOPOLITICS_THEORIES_EN,
    ...ESOTERIC_THEORIES_EN,
];

// Schema version for persisted user-imports and dataset releases.
// Bump on any breaking change to the Theory shape; redux-persist migrations
// in store/store.ts cover stored state, this constant covers exported JSON.
export const DATA_VERSION = '2.0.0';

// Honest counts derived at build time. Surface these in UI rather than
// hardcoded "200+" — the dataset is curated and grows incrementally.
export const THEORY_COUNT = THEORIES_DE.length;
