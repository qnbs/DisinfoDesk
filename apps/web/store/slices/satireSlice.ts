import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { SatireResponse, SatireOptions, Language, SatireParams } from '../../types';
import { generateSatireRouted, aiConfigFromSettings } from '../../services/aiOrchestrationService';
import { dbService } from '../../services/dbService';
import type { RootState } from '../store';

/** The three fictional artifacts the Generator can print. */
export type SatireFormat = 'LEAK' | 'FORUM' | 'ARTICLE';

interface SatireState {
  data: SatireResponse | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
  /** The request whose answer is awaited; the answers of earlier ones are dropped (#373). Not persisted. */
  requestId: string | null;
  /** The format the shown text was written for, so that changing the selection does not re-dress it. Not persisted. */
  format: SatireFormat | null;
}

const initialState: SatireState = {
  data: null,
  status: 'idle',
  error: null,
  requestId: null,
  format: null,
};

/** Asks the configured provider for a fictional text. Nothing is saved; saving is an explicit step. */
export const generateSatire = createAsyncThunk(
  'satire/generate',
  async (
    { language, options }: { language: Language; options: SatireOptions; format: SatireFormat },
    { rejectWithValue, getState },
  ) => {
    try {
      const settings = (getState() as RootState).settings.config;
      return await generateSatireRouted(language, options, aiConfigFromSettings(settings));
    } catch (err) {
      return rejectWithValue((err as Error).message);
    }
  },
);

export const saveSatireToVault = createAsyncThunk(
  'satire/save',
  async ({ satire, params }: { satire: SatireResponse; params: SatireParams }, { rejectWithValue }) => {
    try {
      await dbService.saveSatire({
        id: 'satire_' + Date.now(),
        title: satire.title,
        content: satire.content,
        timestamp: Date.now(),
        params,
      });
      return true;
    } catch (err) {
      return rejectWithValue((err as Error).message);
    }
  },
);

export const satireSlice = createSlice({
  name: 'satire',
  initialState,
  reducers: {
    /** Also abandons a request in flight: its answer, when it comes, is ignored. */
    resetSatire: (state) => {
      state.data = null;
      state.status = 'idle';
      state.error = null;
      state.requestId = null;
      state.format = null;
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
        state.requestId = null;
      })
      .addCase(generateSatire.rejected, (state, action) => {
        if (action.meta.requestId !== state.requestId) return;
        state.status = 'failed';
        state.error = (action.payload as string | undefined) ?? action.error.message ?? null;
        state.requestId = null;
      });
  },
});

export const { resetSatire } = satireSlice.actions;
export default satireSlice.reducer;
