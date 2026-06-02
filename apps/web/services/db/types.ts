import type {
  StoredAnalysis,
  StoredChat,
  StoredSatire,
  StoredMediaAnalysis,
} from '../../types';

interface DBSchema {
  analyses: StoredAnalysis;
  media_analyses: StoredMediaAnalysis;
  chats: StoredChat;
  satires: StoredSatire;
  app_state: { key: string; value: string };
  blob_storage: { id: string; data: Blob; mimeType: string; refCount: number };
}

export type StoreName = keyof DBSchema;

export interface StorageStats {
  usageBytes: number;
  recordCounts: Record<StoreName, number>;
  totalRecords: number;
  encrypted: boolean;
  compressionRatio: number;
  quotaUsage?: number;
  quotaAvailable?: number;
  indexUsage?: Record<string, number>;
}

export interface QueryOptions {
  limit?: number;
  offset?: number;
  orderBy?: 'asc' | 'desc';
  startKey?: string;
  endKey?: string;
}

export interface PerformanceMetrics {
  transactionCount: number;
  averageTransactionTime: number;
  cacheHitRate: number;
  lastCleanup: number;
  expiredRecords: number;
}

export interface StoredEncryptedData {
  iv: ArrayBuffer;
  cipher: ArrayBuffer;
  isEncrypted: true;
}

export interface CacheEntry {
  data: unknown;
  timestamp: number;
  hits: number;
  size: number;
}

export interface BatchOperation {
  store: StoreName;
  data: unknown;
  resolve: () => void;
  reject: (e: Error) => void;
}
