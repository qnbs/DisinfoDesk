import { useCallback } from 'react';
import type { TFunction } from 'i18next';
import type { SystemLog } from '@/types';
import type { ToastContextType } from '@/contexts/toastContextTypes';
import { clearCollectionSnapshots } from '@/hooks/useCollectionRestoration';
import { deleteAllData } from '@/services/localData';
import { persistor } from '@/store/store';
import { APPEARANCE_PREFERENCE_KEY } from '@/utils/appearance';
import { removeItem } from '@/utils/safeStorage';

type ClearingFlag = { current: boolean };
type LogWriter = (message: string, type?: SystemLog['type']) => void;

interface ClearDataOptions {
  clearing: ClearingFlag;
  addLog: LogWriter;
  showToast?: ToastContextType['showToast'];
  t: TFunction;
}

async function clearStoredData({ clearing, addLog, showToast, t }: ClearDataOptions): Promise<boolean> {
  if (clearing.current || !window.confirm(t('settings.wipe.confirm'))) return false;
  clearing.current = true;
  persistor.pause();
  try {
    await persistor.flush();
    const remaining = await deleteAllData();
    clearCollectionSnapshots();
    removeItem(APPEARANCE_PREFERENCE_KEY);
    if (remaining.length > 0) {
      const parts = remaining.map((part) => t(`settings.wipe.parts.${part}`)).join(', ');
      window.alert(t('settings.wipe.incomplete', { parts }));
    }
  } catch {
    clearing.current = false;
    persistor.persist();
    const message = t('settings.wipe.failed');
    addLog(`[VAULT_CLEAR_FAILED] ${message}`, 'error');
    showToast?.(message, 'error');
    return false;
  }
  window.location.reload();
  return true;
}

export function useClearData({ clearing, addLog, showToast, t }: ClearDataOptions): () => Promise<boolean> {
  return useCallback(() => clearStoredData({ clearing, addLog, showToast, t }), [clearing, addLog, showToast, t]);
}
