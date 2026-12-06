import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { SimulationParams } from '../../types';

export const DEFAULT_SIMULATION_PARAMS: SimulationParams = {
  emotionalPayload: 50,
  novelty: 50,
  visualProof: 20,
  echoChamberDensity: 30,
};

/** Toy reproduction-rate index derived strictly from the four user-controlled vector sliders (#379). */
export const calculateR = (params: SimulationParams): number =>
  parseFloat(
    (
      0.5 +
      params.emotionalPayload * 0.04 +
      params.novelty * 0.02 +
      params.visualProof * 0.015 +
      params.echoChamberDensity * 0.01
    ).toFixed(2),
  );

// State holds only the PRESENT; history is managed by store/undoable.ts in store.ts.
interface SimulationState {
  params: SimulationParams;
  rValue: number;
}

const initialState: SimulationState = {
  params: { ...DEFAULT_SIMULATION_PARAMS },
  rValue: calculateR(DEFAULT_SIMULATION_PARAMS),
};

export const simulationSlice = createSlice({
  name: 'simulation',
  initialState,
  reducers: {
    setParams: (state, action: PayloadAction<SimulationParams>) => {
      state.params = action.payload;
      state.rValue = calculateR(action.payload);
    },
    resetParams: () => ({
      params: { ...DEFAULT_SIMULATION_PARAMS },
      rValue: calculateR(DEFAULT_SIMULATION_PARAMS),
    }),
  },
});

export const { setParams, resetParams } = simulationSlice.actions;
export default simulationSlice.reducer;
