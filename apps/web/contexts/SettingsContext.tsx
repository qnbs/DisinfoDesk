import React, {
  createContext, useContext, useEffect, useCallback, useRef
} from 'react';
import { useTranslation } from 'react-i18next';
import { AppSettings, SystemLog } from '../types';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { updateSetting, addLog as reduxAddLog, setActiveTab as reduxSetActiveTab } from '../store/slices/settingsSlice';
import { dbService } from '../services/dbService';
import { deleteAllData } from '../services/localData';
import { persistor } from '../store/store';
import { APPEARANCE_PREFERENCE_KEY } from '../utils/appearance';
import { writeItem } from '../utils/safeStorage';

interface SettingsContextType {
  settings: AppSettings;
  updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  logs: SystemLog[];
  addLog: (message: string, type?: SystemLog['type']) => void;
  /** Resolves to false when the user cancels; nothing is changed in that case. */
  clearData: () => Promise<boolean>;
  exportData: () => Promise<void>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const dispatch = useAppDispatch();
  const { t } = useTranslation();

  // Directly access state from Redux (SSOT)
  const settings = useAppSelector(state => state.settings.config);
  const logs = useAppSelector(state => state.settings.logs);
  const activeTab = useAppSelector(state => state.settings.activeTab);

  const appearancePreferenceRef = useRef(settings.appearancePreference);
  appearancePreferenceRef.current = settings.appearancePreference;

  // Keep the synchronous first-paint hint behind the IndexedDB source of truth.
  useEffect(() => {
    void persistor.flush().then(() => {
      writeItem(APPEARANCE_PREFERENCE_KEY, appearancePreferenceRef.current);
    }).catch((error: unknown) => {
      console.error('Unable to update the appearance first-paint hint; persisted settings remain authoritative.', error);
    });
  }, [settings.appearancePreference]);

  useEffect(() => {
    dbService.onClearedElsewhere(() => {
      persistor.pause();
      window.location.reload();
    });
  }, []);

  useEffect(() => {
    dbService.setAutoCleanup(settings.autoClearCache);
  }, [settings.autoClearCache]);

  const addLog = useCallback((message: string, type: SystemLog['type'] = 'info') => {
    dispatch(reduxAddLog({ message, type }));
  }, [dispatch]);

  const handleUpdateSetting = useCallback(<K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    dispatch(updateSetting({ key, value }));
    addLog(`Configuration updated: [${key}] -> ${value}`, 'info');
  }, [dispatch, addLog]);

  const handleSetActiveTab = useCallback((tab: string) => {
    dispatch(reduxSetActiveTab(tab));
  }, [dispatch]);

  const clearing = useRef(false);

  const clearData = useCallback(async () => {
    // A second deletion must not start while the first one is running.
    if (clearing.current || !window.confirm(t('settings.wipe.confirm'))) return false;
    clearing.current = true;

    // Stop redux-persist first, or it would write the current state back after the deletion.
    persistor.pause();
    try {
      const remaining = await deleteAllData();
      if (remaining.length > 0) {
        const parts = remaining.map((part) => t(`settings.wipe.parts.${part}`)).join(', ');
        window.alert(t('settings.wipe.incomplete', { parts }));
      }
    } catch (error) {
      clearing.current = false;
      persistor.persist();
      addLog(`Vault could not be cleared: ${(error as Error).message}`, 'error');
      return false;
    }
    // Force reload to reset memory state
    window.location.reload();
    return true;
  }, [addLog, t]);

  const exportData = useCallback(async () => {
    const blob = await dbService.exportFullDatabase();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `disinfodesk_vault_export_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    addLog('Vault exported as unencrypted JSON.', 'success');
  }, [addLog]);

  const value = {
    settings,
    updateSetting: handleUpdateSetting,
    logs,
    addLog,
    clearData,
    exportData,
    activeTab,
    setActiveTab: handleSetActiveTab
  };

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used within a SettingsProvider');
  return context;
};
