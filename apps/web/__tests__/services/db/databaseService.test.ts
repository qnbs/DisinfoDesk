// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DatabaseService } from '../../../services/db/databaseService';

class MockBroadcastChannel {
  onmessage: ((event: MessageEvent) => void) | null = null;
  postMessage() {}
  close() {}
}

describe('DatabaseService', () => {
  let service: DatabaseService;

  beforeEach(() => {
    vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);
    vi.stubGlobal('navigator', {
      storage: {
        estimate: vi.fn().mockResolvedValue({ usage: 2_000_000, quota: 10_000_000 }),
      },
    });
    service = new DatabaseService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('reduxStorage getItem returns persisted value field', async () => {
    vi.spyOn(service, 'get').mockResolvedValue({ key: 'root_settings', value: '{"language":"de"}' });

    const value = await service.reduxStorage.getItem('root_settings');
    expect(value).toBe('{"language":"de"}');
    expect(service.get).toHaveBeenCalledWith('app_state', 'root_settings');
  });

  it('reduxStorage setItem writes app_state record', async () => {
    const putSpy = vi.spyOn(service, 'put').mockResolvedValue(undefined);

    await service.reduxStorage.setItem('ui_state', 'payload');
    expect(putSpy).toHaveBeenCalledWith('app_state', { key: 'ui_state', value: 'payload' });
  });

  it('reduxStorage removeItem deletes by key', async () => {
    const deleteSpy = vi.spyOn(service, 'delete').mockResolvedValue(undefined);

    await service.reduxStorage.removeItem('ui_state');
    expect(deleteSpy).toHaveBeenCalledWith('app_state', 'ui_state');
  });

  it('reports storage quota usage', async () => {
    const quota = await service.checkQuota();
    expect(quota.percentage).toBeCloseTo(0.2, 1);
    expect(quota.usage).toBe(2_000_000);
  });

  it('exposes performance metrics with zero baseline', () => {
    const metrics = service.getPerformanceMetrics();
    expect(metrics.transactionCount).toBeGreaterThanOrEqual(0);
    expect(metrics.cacheHitRate).toBeGreaterThanOrEqual(0);
  });
});
