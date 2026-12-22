import { afterEach, describe, it, expect, vi } from 'vitest';
import { isRejectedWithValue, MiddlewareAPI } from '@reduxjs/toolkit';
import { rtkQueryErrorLogger } from '../../store/middleware/errorLogger';

describe('errorLogger middleware', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  const createMiddleware = () => {
    const dispatch = vi.fn();
    const getState = vi.fn();
    const next = vi.fn((action) => action);
    const api = { dispatch, getState } as unknown as MiddlewareAPI;
    const invoke = rtkQueryErrorLogger(api)(next);
    return { dispatch, next, invoke };
  };

  it('passes non-rejected actions through', () => {
    const { next, invoke } = createMiddleware();
    const action = { type: 'settings/setLanguage', payload: 'en' };
    invoke(action);
    expect(next).toHaveBeenCalledWith(action);
  });

  it('logs errors for rejectedWithValue actions', () => {
    const { dispatch, next, invoke } = createMiddleware();

    // Simulate a rejectedWithValue action (matches isRejectedWithValue guard)
    const action = {
      type: 'aiApi/executeQuery/rejected',
      payload: { status: 403, data: { message: 'Forbidden' } },
      meta: {
        arg: { endpointName: 'analyzeTheory' },
        rejectedWithValue: true,
        requestStatus: 'rejected',
        requestId: 'test-id',
        aborted: false,
        condition: false,
      },
      error: { message: 'Rejected' },
    };

    invoke(action);

    // Should still pass action through
    expect(next).toHaveBeenCalledWith(action);

    // Should dispatch a log entry
    if (isRejectedWithValue(action)) {
      expect(dispatch).toHaveBeenCalled();
    }
  });

  it.each(['AIzaSyB' + 'x'.repeat(32), 'AQ.' + 'Ab8_-'.repeat(10)])('keeps a key out of the log and the console (%s)', (key) => {
    const printed = [vi.spyOn(console, 'groupCollapsed'), vi.spyOn(console, 'log')];
    printed.forEach((spy) => spy.mockImplementation(() => {}));
    const { dispatch, invoke } = createMiddleware();
    invoke({
      type: 'aiApi/executeQuery/rejected',
      payload: { data: { message: `Error with key ${key} failed` } },
      meta: { rejectedWithValue: true, requestStatus: 'rejected', requestId: 'test-id', aborted: false, condition: false },
      error: { message: 'Rejected' },
    });

    expect(dispatch.mock.calls[0][0].payload.message).toContain('Error with key [REDACTED] failed');
    expect(JSON.stringify(printed.map((spy) => spy.mock.calls))).not.toContain(key.slice(0, 7));
  });
});
