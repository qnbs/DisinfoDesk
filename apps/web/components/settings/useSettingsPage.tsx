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

const KEY_FORMAT_HINTS: Record<string, string> = {
  KEY_TOO_SHORT: 'settings.apiKeys.keyTooShort',
  INVALID_KEY_FORMAT: 'settings.apiKeys.invalidFormat',
  OTHER_PROVIDER_KEY: 'settings.apiKeys.otherProviderKey',
  UNFAMILIAR_KEY_FORMAT: 'settings.apiKeys.unfamiliarFormat',
};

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

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiKeySaved, setApiKeySaved] = useState(false);
  const [apiKeyStatus, setApiKeyStatus] = useState('');
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const [apiKeyTesting, setApiKeyTesting] = useState(false);
  const [apiKeyFormatHint, setApiKeyFormatHint] = useState('');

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
      const { error, hint } = secureApiKeyService.validateKeyFormat(value);
      const hintKey = KEY_FORMAT_HINTS[error ?? hint ?? ''];
      setApiKeyFormatHint(hintKey ? translate(hintKey, {}, language) : '');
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
      if (testResult.error === 'INVALID_KEY') {
        setApiKeyStatus(translate('settings.apiKeys.keyInvalidAccessDenied', {}, language));
        return;
      }
      await secureApiKeyService.setApiKey(apiKeyInput);
      setApiKeySaved(true);
      setApiKeyInput('');
      setApiKeyFormatHint('');
      setApiKeyVisible(false);
      setApiKeyStatus(
        translate(testResult.ok ? 'settings.apiKeys.savedEncrypted' : 'settings.apiKeys.connectionTestFailed', {}, language),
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
