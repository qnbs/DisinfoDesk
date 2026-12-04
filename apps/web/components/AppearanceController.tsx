import React, { useEffect, useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '@/store/hooks';
import { useSettings } from '@/contexts/SettingsContext';
import { useToast } from '@/contexts/ToastContext';
import { observeAppearance, syncNativeAppearance } from '@/utils/appearance';

/** Keeps document controls, application surfaces, and native window chrome on the persisted appearance. */
export const AppearanceController: React.FC = () => {
  const preference = useAppSelector((state) => state.settings.config.appearancePreference);
  const { addLog } = useSettings();
  const { showToast } = useToast();
  const { t } = useTranslation();

  useLayoutEffect(() => {
    return observeAppearance(preference);
  }, [preference]);

  useEffect(() => {
    let active = true;
    void syncNativeAppearance(preference).catch(() => {
      if (!active) return;
      const message = t('settings.feedback.nativeAppearanceSyncFailed');
      addLog(`[NATIVE_APPEARANCE_SYNC_FAILED] ${message}`, 'error');
      showToast(message, 'error');
    });
    return () => { active = false; };
  }, [preference, addLog, showToast, t]);

  return null;
};
