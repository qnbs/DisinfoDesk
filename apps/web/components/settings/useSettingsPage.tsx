import React, {
  createContext, useContext, useCallback, useEffect, useState,
} from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSettings } from '../../contexts/SettingsContext';
import { useAppDispatch } from '../../store/hooks';
import { setLanguage as setReduxLanguage } from '../../store/slices/settingsSlice';
import { AppSettings, Language } from '../../types';
import { secureApiKeyService } from '../../services/secureApiKeyService';
import { translate } from '../../i18n/translate';

const useSettingsPageLogic = () => {
  const {
    activeTab,
    settings,
    logs,
    updateSetting: contextUpdate,
    clearData,
    exportData,
    setActiveTab: contextSetActiveTab,
  } = useSettings();
  const { language, setLanguage } = useLanguage();
  const dispatch = useAppDispatch();

  const [systemMetrics, setSystemMetrics] = useState<
    { time: number; cpu: number; mem: number; net: number }[]
  >([]);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiKeySaved, setApiKeySaved] = useState(false);
  const [apiKeyStatus, setApiKeyStatus] = useState('');
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const [apiKeyTesting, setApiKeyTesting] = useState(false);
  const [apiKeyFormatHint, setApiKeyFormatHint] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setSystemMetrics((prev) => {
        const next = [
          ...prev,
          {
            time: Date.now(),
            cpu: Math.random() * 30 + 10 + (Math.random() > 0.9 ? 40 : 0),
            mem: Math.random() * 10 + 40,
            net: Math.random() * 50 + 20,
          },
        ];
        return next.slice(-20);
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    secureApiKeyService
      .hasApiKey()
      .then((hasKey) => setApiKeySaved(hasKey))
      .catch(() => setApiKeySaved(false));
  }, []);

  const handleUpdate = useCallback(
    <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
      contextUpdate(key, value);
    },
    [contextUpdate],
  );

  const handleSetLanguage = useCallback(
    (lang: Language) => {
      setLanguage(lang);
      dispatch(setReduxLanguage(lang));
    },
    [setLanguage, dispatch],
  );

  const handleSystemPurge = useCallback(async () => {
    // Reloads the page on success and changes nothing when the user cancels.
    await clearData();
  }, [clearData]);

  const handleApiKeyInputChange = useCallback(
    (value: string) => {
      setApiKeyInput(value);
      if (value.trim()) {
        const { valid, error } = secureApiKeyService.validateKeyFormat(value);
        if (!valid) {
          const hintKey =
            error === 'KEY_TOO_SHORT'
              ? 'settings.apiKeys.keyTooShort'
              : error === 'INVALID_KEY_FORMAT'
                ? 'settings.apiKeys.invalidFormat'
                : '';
          setApiKeyFormatHint(hintKey ? translate(hintKey, {}, language) : '');
        } else {
          setApiKeyFormatHint('');
        }
      } else {
        setApiKeyFormatHint('');
      }
    },
    [language],
  );

  const saveGeminiKey = useCallback(async () => {
    const { valid } = secureApiKeyService.validateKeyFormat(apiKeyInput);
    if (!valid) {
      setApiKeyStatus(
        translate('settings.apiKeys.invalidKeyFormat', {}, language),
      );
      return;
    }
    setApiKeyTesting(true);
    try {
      const testResult = await secureApiKeyService.testApiKey(apiKeyInput);
      if (!testResult.ok) {
        const msg =
          testResult.error === 'INVALID_KEY'
            ? translate('settings.apiKeys.keyInvalidAccessDenied', {}, language)
            : translate('settings.apiKeys.connectionTestFailed', {}, language);
        if (testResult.error === 'INVALID_KEY') {
          setApiKeyStatus(msg);
          setApiKeyTesting(false);
          return;
        }
        setApiKeyStatus(msg);
      }
      await secureApiKeyService.setApiKey(apiKeyInput);
      setApiKeySaved(true);
      setApiKeyInput('');
      setApiKeyFormatHint('');
      setApiKeyVisible(false);
      setApiKeyStatus(
        translate('settings.apiKeys.savedEncrypted', {}, language),
      );
    } catch {
      setApiKeyStatus(
        translate('settings.apiKeys.saveFailed', {}, language),
      );
    } finally {
      setApiKeyTesting(false);
    }
  }, [apiKeyInput, language]);

  const clearGeminiKey = useCallback(async () => {
    await secureApiKeyService.clearApiKey();
    setApiKeySaved(false);
    setApiKeyStatus(
      translate('settings.apiKeys.keyRemoved', {}, language),
    );
  }, [language]);

  return {
    activeTab,
    settings,
    logs,
    language,
    systemMetrics,
    handleUpdate,
    handleExportData: exportData,
    handleSetLanguage,
    handleSetActiveTab: contextSetActiveTab,
    handleSystemPurge,
    apiKeyInput,
    setApiKeyInput: handleApiKeyInputChange,
    apiKeySaved,
    apiKeyStatus,
    apiKeyVisible,
    setApiKeyVisible,
    apiKeyTesting,
    apiKeyFormatHint,
    saveGeminiKey,
    clearGeminiKey,
  };
};

const SettingsPageContext = createContext<
  ReturnType<typeof useSettingsPageLogic> | undefined
>(undefined);

// eslint-disable-next-line react-refresh/only-export-components
export const useSettingsPage = () => {
  const context = useContext(SettingsPageContext);
  if (!context) {
    throw new Error('useSettingsPage must be used within a SettingsPageProvider');
  }
  return context;
};

export const SettingsPageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const logic = useSettingsPageLogic();
  return (
    <SettingsPageContext.Provider value={logic}>
      {children}
    </SettingsPageContext.Provider>
  );
};
