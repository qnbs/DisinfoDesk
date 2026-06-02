/**
 * IndexedDB vault facade — implementation split under ./db/
 * @see apps/web/services/db/
 */
export { dbService } from './db';
export type { StorageStats, QueryOptions, PerformanceMetrics, StoreName } from './db';
