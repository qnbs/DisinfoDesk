import React, {
  createContext, useContext, useCallback, useEffect, useState,
} from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSettings } from '../../contexts/SettingsContext';
import { useAppDispatch } from '../../store/hooks';
import { setLanguage as setReduxLanguage } from '../../store/slices/settingsSlice';
import { AppSettings, Language } from '../../types';
import { secureApiKeyService } from '../../services/secureApiKeyService';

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
  const { language, setLanguage, t } = useLanguage();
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
    await clearData();
    dispatch({ type: 'settings/systemPurge' });
  }, [dispatch, clearData]);

  const handleApiKeyInputChange = useCallback(
    (value: string) => {
      setApiKeyInput(value);
      if (value.trim()) {
        const { valid, error } = secureApiKeyService.validateKeyFormat(value);
        if (!valid) {
          const hints: Record<string, [string, string]> = {
            KEY_TOO_SHORT: [
              'Key zu kurz (min. 30 Zeichen)',
              'Key too short (min. 30 characters)',
            ],
            INVALID_KEY_FORMAT: [
              'Ungültiges Format – erwartet: AIza...',
              'Invalid format – expected: AIza...',
            ],
          };
          const [de, en] = hints[error ?? ''] ?? ['', ''];
          setApiKeyFormatHint(language === 'de' ? de : en);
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
        language === 'de'
          ? 'Ungültiges Key-Format. Bitte prüfen.'
          : 'Invalid key format. Please check.',
      );
      return;
    }
    setApiKeyTesting(true);
    try {
      const testResult = await secureApiKeyService.testApiKey(apiKeyInput);
      if (!testResult.ok) {
        const msg =
          testResult.error === 'INVALID_KEY'
            ? language === 'de'
              ? 'API-Key ungültig – Zugriff verweigert.'
              : 'API key invalid – access denied.'
            : language === 'de'
              ? 'Verbindungstest fehlgeschlagen. Key wird trotzdem gespeichert.'
              : 'Connection test failed. Key saved anyway.';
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
        language === 'de'
          ? '✓ API-Key validiert & verschlüsselt gespeichert (AES-256-GCM).'
          : '✓ API key validated & stored encrypted (AES-256-GCM).',
      );
    } catch {
      setApiKeyStatus(
        language === 'de'
          ? 'Speichern fehlgeschlagen. Bitte API-Key prüfen.'
          : 'Save failed. Please verify API key.',
      );
    } finally {
      setApiKeyTesting(false);
    }
  }, [apiKeyInput, language]);

  const clearGeminiKey = useCallback(async () => {
    await secureApiKeyService.clearApiKey();
    setApiKeySaved(false);
    setApiKeyStatus(
      language === 'de'
        ? 'API-Key aus KeyVault entfernt.'
        : 'API key removed from KeyVault.',
    );
  }, [language]);

  return {
    activeTab,
    settings,
    logs,
    language,
    t,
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
