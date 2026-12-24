import { executionSignal } from '../../services/hybrid/executionAccess';
import { isAbortError } from '../../services/hybrid/types';
import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import { SatireResponse, SatireOptions, Language, SatireParams, StoredSatire } from '../../types';
import { dbService } from '../../services/dbService';
import type { RootState } from '../store';

/** The four fictional artifacts the Generator can print (#372). */
export const SATIRE_FORMATS = ['LEAK', 'FORUM', 'ARTICLE', 'BROADCAST'] as const;
export type SatireFormat = (typeof SATIRE_FORMATS)[number];

export function isSatireFormat(value: string | undefined): value is SatireFormat {
  return value !== undefined && (SATIRE_FORMATS as readonly string[]).includes(value);
}

export interface SatireState {
  data: SatireResponse | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
  /** The request whose answer is awaited; the answers of earlier ones are dropped (#373). Not persisted. */
  requestId: string | null;
  /** The format the shown text was written for, so changing controls or reloading does not re-dress it. Persisted. */
  format: SatireFormat | null;
  /** Immutable generation parameters captured at request time for the displayed result. Persisted. */
  params: SatireParams | null;
  /** Incremented on each fulfilled fabrication so the printed reveal restarts for subsequent runs (#371). Not persisted. */
  generation: number;
}

const initialState: SatireState = {
  data: null,
  status: 'idle',
  error: null,
  requestId: null,
  format: null,
  params: null,
  generation: 0,
};

let fallbackIdSequence = 0;

/** Collision-resistant Vault ID so rapid saves in the same millisecond never overwrite via `put` (#373). */
export function createSatireId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `satire_${globalThis.crypto.randomUUID()}`;
  }
  fallbackIdSequence += 1;
  return `satire_${Date.now()}_${fallbackIdSequence}_${Math.random().toString(36).slice(2, 10)}`;
}

export interface GenerateSatireArg {
  language: Language;
  options: SatireOptions;
  format: SatireFormat;
  /** Immutable parameter snapshot captured at request time. */
  params?: SatireParams;
}

export interface OfflineSpecimenPayload {
  data: SatireResponse;
  format: SatireFormat;
  params: SatireParams;
}

/** Asks the configured provider for a fictional text. Nothing is saved; saving is an explicit step. */
export const generateSatire = createAsyncThunk(
  'satire/generate',
  async (
    { language, options }: GenerateSatireArg,
    { rejectWithValue, getState, signal },
  ) => {
    try {
      const settings = (getState() as RootState).settings.config;
      const requestSignal = executionSignal(signal);
      const { generateSatireRouted, aiConfigFromSettings } = await import('../../services/aiOrchestrationService');
      return await generateSatireRouted(language, options, aiConfigFromSettings(settings, { signal: requestSignal }));
    } catch (err) {
      if (isAbortError(err)) throw err;
      return rejectWithValue((err as Error).message);
    }
  },
);

export const saveSatireToVault = createAsyncThunk(
  'satire/save',
  async ({ satire, params }: { satire: SatireResponse; params?: SatireParams | null }, { rejectWithValue }) => {
    try {
      const entry: StoredSatire = {
        id: createSatireId(),
        title: satire.title,
        content: satire.content,
        timestamp: Date.now(),
        ...(params ? { params: { ...params } } : {}),
        ...(satire.madeBy && { madeBy: satire.madeBy }),
        fictional: true,
      };
      await dbService.saveSatire(entry);
      return entry;
    } catch (err) {
      return rejectWithValue((err as Error).message);
    }
  },
);

export function resolveStoredFormat(format: SatireParams['format']): SatireFormat {
  return isSatireFormat(format) ? format : 'LEAK';
}

export const satireSlice = createSlice({
  name: 'satire',
  initialState,
  reducers: {
    /** Loads a curated offline fictional specimen without contacting any external provider (#372). */
    loadOfflineSpecimen: (state, action: PayloadAction<OfflineSpecimenPayload>) => {
      state.data = { ...action.payload.data };
      state.format = action.payload.format;
      state.params = { ...action.payload.params, format: action.payload.format };
      state.status = 'succeeded';
      state.error = null;
      state.requestId = null;
      state.generation += 1;
    },
    /** Reopens a previously saved Vault satire (including legacy records) without fabricating missing params (#371, #372). */
    reopenSavedSatire: (state, action: PayloadAction<StoredSatire>) => {
      const resolvedFormat = resolveStoredFormat(action.payload.params?.format);
      state.data = { title: action.payload.title, content: action.payload.content };
      state.format = resolvedFormat;
      state.params = action.payload.params
        ? { ...action.payload.params, format: resolvedFormat }
        : null;
      state.status = 'succeeded';
      state.error = null;
      state.requestId = null;
      state.generation += 1;
    },
    /** Abandons an in-flight request while preserving any previously generated artifact (#373). */
    cancelSatire: (state) => {
      state.requestId = null;
      state.error = null;
      state.status = state.data ? 'succeeded' : 'idle';
    },
    /** Also abandons a request in flight: its answer, when it comes, is ignored. */
    resetSatire: (state) => {
      state.data = null;
      state.status = 'idle';
      state.error = null;
      state.requestId = null;
      state.format = null;
      state.params = null;
      state.generation = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(generateSatire.pending, (state, action) => {
        state.status = 'loading';
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(generateSatire.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.requestId) return;
        state.status = 'succeeded';
        state.data = action.payload;
        state.format = action.meta.arg.format;
        state.params = action.meta.arg.params
          ? { ...action.meta.arg.params, format: action.meta.arg.format }
          : null;
        state.generation += 1;
        state.error = null;
        state.requestId = null;
      })
      .addCase(generateSatire.rejected, (state, action) => {
        if (action.meta.requestId !== state.requestId) return;
        state.requestId = null;
        if (action.meta.aborted) {
          state.status = state.data ? 'succeeded' : 'idle';
          state.error = null;
          return;
        }
        state.status = 'failed';
        state.error = (action.payload as string | undefined) ?? action.error.message ?? null;
      });
  },
});

export const { loadOfflineSpecimen, reopenSavedSatire, cancelSatire, resetSatire } = satireSlice.actions;
export default satireSlice.reducer;
