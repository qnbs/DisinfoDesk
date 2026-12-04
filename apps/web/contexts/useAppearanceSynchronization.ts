import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppSettings, SystemLog } from '@/types';
import { useAppDispatch } from '@/store/hooks';
import { updateSetting } from '@/store/slices/settingsSlice';
import { persistor } from '@/store/store';
import { APPEARANCE_PREFERENCE_KEY } from '@/utils/appearance';
import { writeItem } from '@/utils/safeStorage';
import type { ToastContextType } from '@/contexts/toastContext';

const APPEARANCE_SYNC_CHANNEL = 'disinfodesk:appearance:v8';
type AppearancePreference = AppSettings['appearancePreference'];
type Dispatch = ReturnType<typeof useAppDispatch>;
type ClearingFlag = { current: boolean };

interface AppearanceMessage {
  type: 'appearance-preference';
  preference: AppearancePreference;
}

interface AppearanceSynchronizationOptions {
  preference: AppearancePreference;
  addLog: (message: string, type?: SystemLog['type']) => void;
  showToast?: ToastContextType['showToast'];
  clearing: ClearingFlag;
}

function isAppearancePreference(value: unknown): value is AppearancePreference {
  return value === 'dark' || value === 'light' || value === 'system';
}

function isAppearanceMessage(value: unknown): value is AppearanceMessage {
  if (typeof value !== 'object' || value === null) return false;
  const message = value as { type?: unknown; preference?: unknown };
  return message.type === 'appearance-preference' && isAppearancePreference(message.preference);
}

function handleAppearanceMessage(dispatch: Dispatch, event: MessageEvent<unknown>): void {
  if (!isAppearanceMessage(event.data)) return;
  dispatch(updateSetting({ key: 'appearancePreference', value: event.data.preference }));
}

function openAppearanceChannel(dispatch: Dispatch): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  try {
    const channel = new BroadcastChannel(APPEARANCE_SYNC_CHANNEL);
    channel.onmessage = (event: MessageEvent<unknown>) => handleAppearanceMessage(dispatch, event);
    return channel;
  } catch {
    return null;
  }
}

export function useAppearanceSynchronization({ preference, addLog, showToast, clearing }: AppearanceSynchronizationOptions) {
  const dispatch = useAppDispatch();
  const { t } = useTranslation();
  const channel = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const activeChannel = openAppearanceChannel(dispatch);
    channel.current = activeChannel;
    return () => {
      channel.current = null;
      activeChannel?.close();
    };
  }, [dispatch]);

  useEffect(() => {
    let active = true;
    void persistor.flush().then(() => {
      if (active && !clearing.current) writeItem(APPEARANCE_PREFERENCE_KEY, preference);
    }).catch(() => {
      if (!active || clearing.current) return;
      const message = t('settings.feedback.appearancePersistFailed');
      addLog(`[PERSISTENCE_FLUSH_FAILED] ${message}`, 'error');
      showToast?.(message, 'error');
    });
    return () => {
      active = false;
    };
  }, [preference, addLog, showToast, t, clearing]);

  return useCallback((value: AppearancePreference) => {
    try {
      channel.current?.postMessage({ type: 'appearance-preference', preference: value });
    } catch {
      const message = t('settings.feedback.appearanceSyncFailed');
      addLog(`[APPEARANCE_SYNC_FAILED] ${message}`, 'error');
      showToast?.(message, 'error');
    }
  }, [addLog, showToast, t]);
}
