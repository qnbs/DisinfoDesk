import React, { useEffect } from 'react';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { updateSetting } from '../store/slices/settingsSlice';

/**
 * Router-level enforcement of the onboarding consent triplet.
 * If any of (hasSeenOnboarding, hasAgeConsent, hasAcceptedPrivacy) is false,
 * route content is suppressed so the OnboardingTour overlay (rendered in Layout)
 * remains the only interactable surface.
 *
 * Why: the README and OnboardingTour declare a mandatory 16+ age-gate and
 * privacy-policy acceptance. Previously these were UI-only checkboxes —
 * direct hash navigation (`/#/dangerous`) or a Redux DevTools dispatch of
 * `settings/completeOnboarding` bypassed the gate. This guard closes both holes.
 */
export const ConsentGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const config = useAppSelector(s => s.settings.config);
  const dispatch = useAppDispatch();

  const allGated =
    config.hasSeenOnboarding && config.hasAgeConsent && config.hasAcceptedPrivacy;

  useEffect(() => {
    if (config.hasSeenOnboarding && (!config.hasAgeConsent || !config.hasAcceptedPrivacy)) {
      dispatch(updateSetting({ key: 'hasSeenOnboarding', value: false }));
    }
  }, [config.hasSeenOnboarding, config.hasAgeConsent, config.hasAcceptedPrivacy, dispatch]);

  if (!allGated) return null;
  return <>{children}</>;
};
