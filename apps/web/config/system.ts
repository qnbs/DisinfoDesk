
import { AppSettings } from '../types';
import { DEFAULT_MODELS } from './aiModels';

export const APP_CONFIG = {
    UI: {
        ANIMATION_DURATION: 300,
        MAX_HISTORY: 50,
        TOAST_DURATION: 3000
    }
} as const;

/** Bump when privacy policy text changes — triggers re-consent for returning users. */
export const PRIVACY_POLICY_VERSION = '2026-12-06.1';

export const DEFAULT_SETTINGS: AppSettings = {
    aiProvider: 'gemini',
    aiTemperature: 0.7,
    aiModelVersion: DEFAULT_MODELS.gemini,
    ollamaEndpoint: 'http://localhost:11434',
    thinkingBudget: 1024,
    hybridExecutionMode: 'selected-provider',

    // Keep the established appearance for new installs and existing users migrating from v7.
    appearancePreference: 'dark',
    highContrast: false,
    reducedMotion: false,
    fontSize: 'medium',
    soundEnabled: true,

    autoClearCache: false,
    hasSeenOnboarding: false,
    hasAgeConsent: false,
    hasAcceptedPrivacy: false,
    acceptedPrivacyVersion: '',
};
