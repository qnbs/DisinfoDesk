import type {
  StoredAnalysis,
  StoredChat,
  StoredMediaAnalysis,
  StoredSatire,
} from '../types';

export type VaultTab = 'ANALYSES' | 'MEDIA' | 'CHATS' | 'SATIRES';
export type VaultRecord = StoredAnalysis | StoredChat | StoredSatire | StoredMediaAnalysis;
export type VaultStoreName = 'analyses' | 'media_analyses' | 'chats' | 'satires';

export const VAULT_BANK_IDS: readonly VaultTab[] = ['ANALYSES', 'MEDIA', 'CHATS', 'SATIRES'];
export const VAULT_OVERLAY_MEDIA_QUERY = '(width < 80rem)';
export const VAULT_SPLIT_SCROLL_MEDIA_QUERY = '(min-width: 48rem)';

export const VAULT_STORE_MAP: Record<VaultTab, VaultStoreName> = {
  ANALYSES: 'analyses',
  MEDIA: 'media_analyses',
  CHATS: 'chats',
  SATIRES: 'satires',
};

const KEY_OFFSET: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

export const getNextVaultTab = (current: VaultTab, key: string): VaultTab | null => {
  if (key === 'Home') return VAULT_BANK_IDS[0];
  if (key === 'End') return VAULT_BANK_IDS[VAULT_BANK_IDS.length - 1];
  const offset = KEY_OFFSET[key];
  if (offset === undefined) return null;
  const idx = VAULT_BANK_IDS.indexOf(current);
  return VAULT_BANK_IDS[(idx + offset + VAULT_BANK_IDS.length) % VAULT_BANK_IDS.length];
};

export const formatVaultBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${['B', 'KB', 'MB', 'GB'][i]}`;
};

export const isVaultOverlayViewport = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(VAULT_OVERLAY_MEDIA_QUERY).matches;
};

export const isVaultSplitScrollViewport = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(VAULT_SPLIT_SCROLL_MEDIA_QUERY).matches;
};

export const getVaultRecordSummary = (
  record: StoredAnalysis | StoredMediaAnalysis,
): string | null => {
  const { data } = record;
  if (!data) return null;
  if ('fullDescription' in data) return data.fullDescription || null;
  if ('plotSummary' in data) return data.plotSummary || null;
  return null;
};

export const parseVaultRecordUpdate = (raw: string, id: string): VaultRecord | null => {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object') return null;
    if (parsed === null) return null;
    if (Array.isArray(parsed)) return null;
    return { ...(parsed as Record<string, unknown>), id } as VaultRecord;
  } catch {
    return null;
  }
};
