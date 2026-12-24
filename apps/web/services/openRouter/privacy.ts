/**
 * Which hosts may receive what the user writes. It is read when a request is built, so no part of the app can forget
 * it. Everything that is not a clear choice counts as the default, which excludes hosts that collect inputs.
 */
import { OPENROUTER_PRIVACY_KEY } from '../../config/storageNames';
import type { OpenRouterPrivacy } from './messages';

export const PRIVACY_LEVELS = ['nothingStored', 'noCollection', 'any'] as const;
export type PrivacyLevel = (typeof PRIVACY_LEVELS)[number];
const DEFAULT_LEVEL: PrivacyLevel = 'noCollection';

const REQUESTED: Readonly<Record<PrivacyLevel, OpenRouterPrivacy>> = {
  nothingStored: { zeroRetention: true },
  noCollection: {},
  any: { allowDataCollection: true },
};

/** Holds a choice that could not be stored. */
let inMemory: PrivacyLevel | null = null;

export function privacyLevel(): PrivacyLevel {
  if (inMemory) return inMemory;
  try {
    const stored = localStorage.getItem(OPENROUTER_PRIVACY_KEY);
    return PRIVACY_LEVELS.find((level) => level === stored) ?? DEFAULT_LEVEL;
  } catch {
    return DEFAULT_LEVEL;
  }
}

export function setPrivacyLevel(level: PrivacyLevel): void {
  try {
    localStorage.setItem(OPENROUTER_PRIVACY_KEY, level);
    inMemory = null;
  } catch {
    inMemory = level;
  }
}

export const requestedPrivacy = (): OpenRouterPrivacy => REQUESTED[privacyLevel()];
