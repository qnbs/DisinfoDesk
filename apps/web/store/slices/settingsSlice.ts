
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AppSettings, SystemLog, Language } from '../../types';
import { DEFAULT_SETTINGS, PRIVACY_POLICY_VERSION } from '../../config/system';
import { resolveInitialLanguage } from '../../utils/languageResolution';
import { redactSecrets } from '../../utils/redactSecrets';

interface SettingsState {
  config: AppSettings;
  language: Language;
  logs: SystemLog[];
  activeTab: string;
}

const initialState: SettingsState = {
  config: DEFAULT_SETTINGS,
  language: resolveInitialLanguage(),
  logs: [],
  activeTab: 'GENERAL'
};

export const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    updateSetting: (state, action: PayloadAction<{ key: keyof AppSettings; value: AppSettings[keyof AppSettings] }>) => {
      (state.config as Record<string, unknown>)[action.payload.key] = action.payload.value;
    },
    setLanguage: (state, action: PayloadAction<Language>) => {
      state.language = action.payload;
    },
    addLog: (state, action: PayloadAction<{ message: string; type: SystemLog['type'] }>) => {
      const newLog: SystemLog = {
        id: Date.now().toString() + Math.random(),
        timestamp: new Date().toLocaleTimeString(),
        message: redactSecrets(action.payload.message),
        type: action.payload.type
      };
      state.logs.push(newLog);
      if (state.logs.length > 50) state.logs.shift(); // Keep last 50
    },
    setActiveTab: (state, action: PayloadAction<string>) => {
      state.activeTab = action.payload;
    },
    clearLogs: (state) => {
      state.logs = [];
    },
    completeOnboarding: (state) => {
      state.config.hasSeenOnboarding = true;
    },
    setAgeConsent: (state) => {
      state.config.hasAgeConsent = true;
    },
    setPrivacyAccepted: (state) => {
      state.config.hasAcceptedPrivacy = true;
      state.config.acceptedPrivacyVersion = PRIVACY_POLICY_VERSION;
    }
  },
});

export const { updateSetting, setLanguage, addLog, setActiveTab, clearLogs, completeOnboarding, setAgeConsent, setPrivacyAccepted } = settingsSlice.actions;
export default settingsSlice.reducer;
