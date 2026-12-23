import { updateExecutionSettings } from '../services/hybrid/executionAccess';
import { configureStore, combineReducers, UnknownAction, Reducer } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import {
  persistStore,
  persistReducer,
  createMigrate,
  createTransform,
  type MigrationManifest,
  type PersistedState,
  FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER
} from 'redux-persist';
import type { Language } from '../types';
import { resolveInitialLanguage } from '../utils/languageResolution';
import { undoable } from './undoable';
import { migrateSettingsV3ToV4 } from './migrations/settingsV4';
import { migrateSettingsV5ToV6 } from './migrations/settingsV6';
import { migrateSettingsV6ToV7 } from './migrations/settingsV7';
import { migrateSettingsV7ToV8 } from '@/store/migrations/settingsV8';
import { migrateV4ToV5 } from './migrations/v5';
import { migrateUiToV4 } from './migrations/uiV4';

// Slices
import settingsReducer from './slices/settingsSlice';
import theoriesReducer from './slices/theoriesSlice';
import authorsReducer from './slices/authorsSlice';
import simulationReducer, { resetParams } from './slices/simulationSlice';
import satireReducer, { SATIRE_FORMATS } from './slices/satireSlice';
import uiReducer from './slices/uiSlice';

// API & Services
import { aiApi } from './api/aiApi';
import { dbService } from '../services/dbService';

// Middleware
import { listenerMiddleware } from './middleware/appListeners';
import { rtkQueryErrorLogger } from './middleware/errorLogger';

// --- Persistence Strategies ---
//
// Version bumps without a matching migration entry would silently keep stale
// shapes. Each persistor below ships a MigrationManifest so future schema
// changes can transform inbound state explicitly. Add a new numeric key when
// you bump `version`; identity migrations are baselines for the current shape.

const settingsMigrations: MigrationManifest = {
  2: (state: PersistedState) => state,
  3: (state: PersistedState) => state,
  4: migrateSettingsV3ToV4,
  5: migrateSettingsV3ToV4,
  6: migrateSettingsV5ToV6,
  7: migrateSettingsV6ToV7,
  8: migrateSettingsV7ToV8,
};

const theoriesMigrations: MigrationManifest = {
  2: (state: PersistedState) => state,
  3: (state: PersistedState) => state,
  4: (state: PersistedState) => state,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  5: (state: PersistedState) => migrateV4ToV5(state as any) as PersistedState,
};

/** The tabs of the detail page no longer exist. */
const withoutTheoryTabs = (state: PersistedState): PersistedState => {
  const { theoryDetails: _removed, ...rest } = (state ?? {}) as NonNullable<PersistedState> & { theoryDetails?: unknown };
  return state && rest;
};

const uiMigrations: MigrationManifest = {
  1: (state: PersistedState) => state,
  2: (state: PersistedState) => state,
  3: withoutTheoryTabs,
  4: migrateUiToV4,
};

const isSatireFormat = (value: unknown): boolean =>
  typeof value === 'string' && (SATIRE_FORMATS as readonly string[]).includes(value);

/** v1 persisted only `data`; v2 adds `format` and `params` with safe defaults for legacy records (#373). */
const migrateSatireV1ToV2 = (state: PersistedState): PersistedState => {
  if (!state) return state;
  const legacy = state as NonNullable<PersistedState> & {
    format?: unknown;
    params?: unknown;
  };
  return {
    ...legacy,
    format: isSatireFormat(legacy.format) ? legacy.format : null,
    params: legacy.params && typeof legacy.params === 'object' ? legacy.params : null,
  } as PersistedState;
};

const satireMigrations: MigrationManifest = {
  1: (state: PersistedState) => state,
  2: migrateSatireV1ToV2,
};

const migrateOpts = { debug: false } as const;

/** Reconcile persisted language against explicit preference -> browser locale -> English fallback (#225). */
export const reconcileLanguageTransform = createTransform<Language, Language>(
  (inboundState) => inboundState,
  () => resolveInitialLanguage(),
  { whitelist: ['language'] },
);

const rootPersistConfig = {
  key: 'root_settings',
  version: 8,
  storage: dbService.reduxStorage,
  whitelist: ['config', 'language', 'logs', 'activeTab'],
  transforms: [reconcileLanguageTransform],
  migrate: createMigrate(settingsMigrations, migrateOpts),
  timeout: 5000,
};

const theoriesPersistConfig = {
  key: 'theory_data',
  version: 5,
  storage: dbService.reduxStorage,
  whitelist: ['favorites', 'entitiesDe', 'entitiesEn'],
  migrate: createMigrate(theoriesMigrations, migrateOpts),
  timeout: 10000,
};

const uiPersistConfig = {
  key: 'ui_state',
  version: 4,
  storage: dbService.reduxStorage,
  whitelist: ['chat', 'activeFileId'],
  migrate: createMigrate(uiMigrations, migrateOpts),
  timeout: 5000,
};

const satirePersistConfig = {
  key: 'satire_data',
  version: 2,
  storage: dbService.reduxStorage,
  whitelist: ['data', 'format', 'params'],
  migrate: createMigrate(satireMigrations, migrateOpts),
  timeout: 5000,
};

// --- Reducer Composition ---

const appReducer = combineReducers({
    settings: persistReducer(rootPersistConfig, settingsReducer),
    theories: persistReducer(theoriesPersistConfig, theoriesReducer),
  authors: authorsReducer,
    ui: persistReducer(uiPersistConfig, uiReducer),
    simulation: undoable(simulationReducer, {
        limit: 50,
        excludeTypes: [resetParams.type],
    }),
    satire: persistReducer(satirePersistConfig, satireReducer),
    [aiApi.reducerPath]: aiApi.reducer,
});

const rootReducer: Reducer = (state: ReturnType<typeof appReducer> | undefined, action: UnknownAction) => {
  if (action.type === 'settings/systemPurge') {
    state = undefined;
  }
  return appReducer(state, action);
};

// --- Store Instantiation ---

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignored actions for redux-persist to avoid non-serializable checks on register/persist functions
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
        // Warn only if serialization check takes too long (dev mode perf optimization)
        warnAfter: 128, 
      },
      // Increase warning threshold for immutable state checks in dev mode
      immutableCheck: { warnAfter: 128 }
    })
    .prepend(listenerMiddleware.middleware)
    .concat(aiApi.middleware)
    .concat(rtkQueryErrorLogger),
  devTools: (import.meta as unknown as { env: { DEV: boolean } }).env.DEV ? {
    name: 'DisinfoDesk OS',
    trace: true,
    traceLimit: 25,
  } : false,
});

let lastConfig = store.getState().settings.config;
updateExecutionSettings(lastConfig);
store.subscribe(() => {
  const config = store.getState().settings.config;
  if (config === lastConfig) return;
  lastConfig = config;
  updateExecutionSettings(config);
});

export const persistor = persistStore(store);

/** Persist partition configs (exported for regression tests). */
export { rootPersistConfig, uiPersistConfig, satirePersistConfig };

setupListeners(store.dispatch);

// --- Type Definitions ---
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
