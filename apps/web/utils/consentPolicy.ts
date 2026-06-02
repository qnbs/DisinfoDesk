import { PRIVACY_POLICY_VERSION } from '../config/system';
import type { AppSettings } from '../types';

/** Privacy acceptance matches the currently shipped policy revision. */
export function hasValidPrivacyConsent(config: AppSettings): boolean {
  return config.hasAcceptedPrivacy && config.acceptedPrivacyVersion === PRIVACY_POLICY_VERSION;
}

/** All router consent gates satisfied (onboarding + age + current privacy policy). */
export function isConsentGateOpen(config: AppSettings): boolean {
  return config.hasSeenOnboarding && config.hasAgeConsent && hasValidPrivacyConsent(config);
}
