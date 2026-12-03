import { describe, it, expect } from 'vitest';
import { configureStore, combineReducers } from '@reduxjs/toolkit';
import settingsReducer from '../../store/slices/settingsSlice';
import theoriesReducer from '../../store/slices/theoriesSlice';
import simulationReducer from '../../store/slices/simulationSlice';
import satireReducer from '../../store/slices/satireSlice';
import { listenerMiddleware } from '../../store/middleware/appListeners';
import { toggleFavorite } from '../../store/slices/theoriesSlice';
import { setParams } from '../../store/slices/simulationSlice';
import { generateSatire } from '../../store/slices/satireSlice';
import { THEORIES_DE_FULL } from '../../constants';

const theoryId = THEORIES_DE_FULL[0]!.id;

function createListenerStore() {
  return configureStore({
    reducer: combineReducers({
      settings: settingsReducer,
      theories: theoriesReducer,
      simulation: simulationReducer,
      satire: satireReducer,
    }),
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ serializableCheck: false }).prepend(listenerMiddleware.middleware),
  });
}

async function flushListeners() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('appListeners', () => {
  it('logs favorite archive events with theory title', async () => {
    const store = createListenerStore();
    store.dispatch(toggleFavorite(theoryId));
    await flushListeners();

    const logs = store.getState().settings.logs;
    expect(logs.some((log) => log.message.includes('Archive: Added to favorites'))).toBe(true);
    expect(logs.some((log) => log.message.includes(THEORIES_DE_FULL[0]!.title))).toBe(true);
  });

  it('logs favorite removal and falls back to id when theory is unknown', async () => {
    const store = createListenerStore();
    const unknownId = 'unknown-theory-id';

    store.dispatch(toggleFavorite(unknownId));
    await flushListeners();

    const logs = store.getState().settings.logs;
    expect(logs.some((log) => log.message.includes(`[${unknownId}]`))).toBe(true);

    store.dispatch(toggleFavorite(unknownId));
    await flushListeners();
    expect(store.getState().settings.logs.some((log) => log.message.includes('Removed from favorites'))).toBe(true);
  });

  it('skips simulation warnings when parameters are within safe range', async () => {
    const store = createListenerStore();
    store.dispatch(setParams({
      emotionalPayload: 50,
      novelty: 50,
      visualProof: 20,
      echoChamberDensity: 30,
    }));
    await flushListeners();

    expect(store.getState().settings.logs).toHaveLength(0);
  });

  it('logs simulation warnings when thresholds are exceeded', async () => {
    const store = createListenerStore();
    store.dispatch(setParams({
      emotionalPayload: 96,
      novelty: 50,
      visualProof: 20,
      echoChamberDensity: 91,
    }));
    await flushListeners();

    const messages = store.getState().settings.logs.map((log) => log.message);
    expect(messages.some((msg) => msg.includes('Echo Chamber density critical'))).toBe(true);
    expect(messages.some((msg) => msg.includes('Emotional Payload at max capacity'))).toBe(true);
  });

  it('logs satire generation success only for the active request and ignores dropped stale responses', async () => {
    const store = createListenerStore();
    const arg = { language: 'de' as const, options: {}, format: 'LEAK' as const };

    // A stale fulfillment whose requestId does not match the active request must not log
    store.dispatch(generateSatire.fulfilled({ title: 'Stale Narrative', content: 'Ignored' }, 'stale-req', arg));
    await flushListeners();
    expect(store.getState().settings.logs).toHaveLength(0);

    // Active pending -> fulfilled logs normally
    store.dispatch(generateSatire.pending('active-req', arg));
    store.dispatch(generateSatire.fulfilled({ title: 'Test Narrative', content: 'Satire body' }, 'active-req', arg));
    await flushListeners();

    const logs = store.getState().settings.logs;
    expect(logs.some((log) => log.message.includes('Generator: New narrative synthesized "Test Narrative"'))).toBe(true);
    expect(logs.some((log) => log.message.includes('Stale Narrative'))).toBe(false);
    expect(logs.some((log) => log.type === 'success')).toBe(true);
  });
});
