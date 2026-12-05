import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppSettings, SystemLog } from '@/types';
import { useAppDispatch } from '@/store/hooks';
import { updateSetting } from '@/store/slices/settingsSlice';
import { persistor } from '@/store/store';
import { dbService } from '@/services/dbService';
import { APPEARANCE_PREFERENCE_KEY } from '@/utils/appearance';
import { removeItem, writeItem } from '@/utils/safeStorage';
import type { ToastContextType } from '@/contexts/toastContextTypes';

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

function useAppearanceChannel(dispatch: Dispatch) {
  const channel = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    const activeChannel = openAppearanceChannel(dispatch);
    channel.current = activeChannel;
    return () => {
      channel.current = null;
      activeChannel?.close();
    };
  }, [dispatch]);
  return channel;
}

function persistAppearanceHint(
  active: boolean,
  clearing: ClearingFlag,
  preference: AppearancePreference,
): void {
  if (!active || clearing.current) return;
  // The missing hint already boots Dark, including on the first load after a data wipe.
  if (preference === 'dark') removeItem(APPEARANCE_PREFERENCE_KEY);
  else writeItem(APPEARANCE_PREFERENCE_KEY, preference);
}

function reportAppearancePersistenceFailure(
  active: boolean,
  clearing: ClearingFlag,
  addLog: AppearanceSynchronizationOptions['addLog'],
  showToast: AppearanceSynchronizationOptions['showToast'],
  message: string,
): void {
  if (!active || clearing.current) return;
  addLog(`[PERSISTENCE_FLUSH_FAILED] ${message}`, 'error');
  showToast?.(message, 'error');
}

function useAppearanceHintPersistence({
  preference,
  addLog,
  showToast,
  clearing,
  message,
}: AppearanceSynchronizationOptions & { message: string }): void {
  useEffect(() => {
    let active = true;
    void persistor.flush()
      .then(() => dbService.waitForRootSettingsWrite())
      .then(() => persistAppearanceHint(active, clearing, preference))
      .catch(() => reportAppearancePersistenceFailure(active, clearing, addLog, showToast, message));
    return () => {
      active = false;
    };
  }, [preference, addLog, showToast, clearing, message]);
}

function useAppearancePreferenceBroadcaster(
  channel: ReturnType<typeof useAppearanceChannel>,
  addLog: AppearanceSynchronizationOptions['addLog'],
  showToast: AppearanceSynchronizationOptions['showToast'],
  message: string,
) {
  return useCallback((value: AppearancePreference) => {
    try {
      channel.current?.postMessage({ type: 'appearance-preference', preference: value });
    } catch {
      addLog(`[APPEARANCE_SYNC_FAILED] ${message}`, 'error');
      showToast?.(message, 'error');
    }
  }, [channel, addLog, showToast, message]);
}

export function useAppearanceSynchronization({ preference, addLog, showToast, clearing }: AppearanceSynchronizationOptions) {
  const dispatch = useAppDispatch();
  const { t } = useTranslation();
  const channel = useAppearanceChannel(dispatch);

  useAppearanceHintPersistence({
    preference,
    addLog,
    showToast,
    clearing,
    message: t('settings.feedback.appearancePersistFailed'),
  });

  return useAppearancePreferenceBroadcaster(
    channel,
    addLog,
    showToast,
    t('settings.feedback.appearanceSyncFailed'),
  );
}
