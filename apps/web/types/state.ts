import type { HybridResultEnvelope } from '../services/hybrid/types';

import { MediaType, TheoryDetail, type MadeBy } from './models';
import { MediaAnalysisResponse } from './api';
import { Message } from './ui';
import type { HybridExecutionMode } from '../services/hybrid/types';

// --- Settings ---

export const FONT_SIZES = ['small', 'medium', 'large'] as const;
export type FontSize = (typeof FONT_SIZES)[number];
export type AppearancePreference = 'dark' | 'light' | 'system';
export type AIProvider = 'gemini' | 'xai' | 'anthropic' | 'openrouter' | 'ollama' | 'chrome';

/** Every setting must have an effect (`__tests__/config/settingsContract.test.ts`). */
export interface AppSettings {
  // AI
  aiProvider: AIProvider;
  aiTemperature: number; // 0.0 to 1.0, Ollama only
  aiModelVersion: string;
  ollamaEndpoint: string;
  thinkingBudget: number; // Tokens for reasoning
  hybridExecutionMode: HybridExecutionMode;

  // Interface
  appearancePreference: AppearancePreference;
  highContrast: boolean;
  reducedMotion: boolean;
  fontSize: FontSize;
  soundEnabled: boolean;

  // Privacy
  autoClearCache: boolean;
  hasSeenOnboarding: boolean;
  hasAgeConsent: boolean; // User confirmed 16+ age
  hasAcceptedPrivacy: boolean;
  acceptedPrivacyVersion: string; // Matches PRIVACY_POLICY_VERSION when current
}

export interface SystemLog {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

// --- Storage / Vault ---

export type AnalysisExecution = Omit<HybridResultEnvelope<never>, 'data'> & {
  analysisId: string;
  /** Identity of the inputs and configuration under which this record is reusable. */
  cacheKey: string;
};

export interface StoredAnalysis {
  id: string;
  title: string;
  timestamp: number;
  data: TheoryDetail;
  language: 'de' | 'en';
  notes?: string;
  execution?: AnalysisExecution;
}

export interface StoredMediaAnalysis {
  id: string;
  title: string;
  timestamp: number;
  data: MediaAnalysisResponse;
  language: 'de' | 'en';
  mediaType: MediaType;
}

export interface StoredChat {
  id: string;
  title: string;
  timestamp: number;
  messages: Message[];
}

export interface SatireParams {
  subject: string;
  archetype: string;
  paranoia: number;
  /** The artifact the text was written for; missing in records saved before #373. */
  format?: string;
  /** Distinguishes fixed offline specimens from parameter-aware AI generations (#372). */
  origin?: 'specimen' | 'provider';
}

export interface StoredSatire {
  id: string;
  title: string;
  timestamp: number;
  content: string;
  /** Parameter snapshot captured when generated/loaded; omitted for paramless legacy records (#371, #372). */
  params?: SatireParams;
  madeBy?: MadeBy;
  /** Persistent marker so saved Generator outputs stay labeled as fictional satire in Vault and exports (#372). */
  fictional?: true;
}

export interface VaultBackup {
  analyses: StoredAnalysis[];
  media_analyses: StoredMediaAnalysis[];
  chats: StoredChat[];
  satires: StoredSatire[];
  settings: { key: string; value: string }[];
  meta: {
    timestamp: number;
    version: number;
    app: string;
    schema: string;
  };
}
