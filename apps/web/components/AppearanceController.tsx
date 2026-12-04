import React, { useEffect, useLayoutEffect } from 'react';
import { useAppSelector } from '../store/hooks';
import { observeAppearance, syncNativeAppearance } from '../utils/appearance';

/** Keeps document controls, application surfaces, and native window chrome on the persisted appearance. */
export const AppearanceController: React.FC = () => {
  const preference = useAppSelector((state) => state.settings.config.appearancePreference);

  useLayoutEffect(() => {
    return observeAppearance(preference);
  }, [preference]);

  useEffect(() => {
    let active = true;
    void syncNativeAppearance(preference).catch((error: unknown) => {
      if (active) console.error('Unable to apply the selected desktop window theme.', error);
    });
    return () => { active = false; };
  }, [preference]);

  return null;
};
