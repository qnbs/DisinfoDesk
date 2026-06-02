import { describe, it, expect } from 'vitest';
import { DEFAULT_SETTINGS, PRIVACY_POLICY_VERSION } from '../../constants';
import { hasValidPrivacyConsent, isConsentGateOpen } from '../../utils/consentPolicy';

describe('consentPolicy', () => {
  it('requires matching privacy policy version', () => {
    const stale = {
      ...DEFAULT_SETTINGS,
      hasAcceptedPrivacy: true,
      acceptedPrivacyVersion: '2024-01-01',
    };
    expect(hasValidPrivacyConsent(stale)).toBe(false);

    const current = {
      ...stale,
      acceptedPrivacyVersion: PRIVACY_POLICY_VERSION,
    };
    expect(hasValidPrivacyConsent(current)).toBe(true);
  });

  it('opens consent gate only when onboarding, age, and privacy are valid', () => {
    expect(isConsentGateOpen(DEFAULT_SETTINGS)).toBe(false);

    const complete = {
      ...DEFAULT_SETTINGS,
      hasSeenOnboarding: true,
      hasAgeConsent: true,
      hasAcceptedPrivacy: true,
      acceptedPrivacyVersion: PRIVACY_POLICY_VERSION,
    };
    expect(isConsentGateOpen(complete)).toBe(true);
  });
});
