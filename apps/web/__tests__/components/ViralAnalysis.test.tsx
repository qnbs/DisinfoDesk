import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { undoable } from '@/store/undoable';
import i18n from '@/i18n/init';
import { ViralAnalysis } from '@/components/ViralAnalysis';
import {
  applyTool,
  consumeFixedSteps,
  createFixedClock,
  createWorld,
  measureWorld,
  resizeWorld,
  stepWorld,
} from '@/components/virality/seirEngine';
import { LanguageProvider } from '@/contexts/LanguageContext';
import en from '@/locales/en/viralPage.json';
import de from '@/locales/de/viralPage.json';
import settingsReducer, { setLanguage, updateSetting } from '@/store/slices/settingsSlice';
import simulationReducer, { DEFAULT_SIMULATION_PARAMS, resetParams } from '@/store/slices/simulationSlice';
import uiReducer from '@/store/slices/uiSlice';

function renderVirality(language: 'en' | 'de' = 'en') {
  const store = configureStore({
    reducer: {
      settings: settingsReducer,
      simulation: undoable(simulationReducer, {
        limit: 50,
        excludeTypes: [resetParams.type],
      }),
      ui: uiReducer,
    },
  });
  store.dispatch(setLanguage(language));
  render(
    <Provider store={store}>
      <LanguageProvider>
        <MemoryRouter initialEntries={['/virality']}>
          <ViralAnalysis />
        </MemoryRouter>
      </LanguageProvider>
    </Provider>,
  );
  return store;
}

beforeEach(async () => {
  await i18n.changeLanguage('en');
});
afterEach(cleanup);

describe('seirEngine', () => {
  it('initializes deterministically, advances spread, and responds to CURE and INFECT tools', () => {
    const world = createWorld({ size: { width: 600, height: 400 }, count: 80, seed: 42 });
    const initial = measureWorld(world);
    expect(initial.total).toBe(80);
    expect(initial.infected).toBe(4);
    expect(initial.susceptible).toBe(76);

    for (let i = 0; i < 60; i += 1) {
      stepWorld(world, { emotionalPayload: 90, novelty: 80, visualProof: 80, echoChamberDensity: 80 });
    }
    const progressed = measureWorld(world);
    expect(progressed.infected + progressed.incubating + progressed.recovered).toBeGreaterThan(4);

    // Infect a cluster near an existing susceptible node
    const target = world.agents.find((a) => a.state === 'SUSCEPTIBLE');
    if (target) {
      const infectedAdded = applyTool(world, { origin: { x: target.x, y: target.y }, tool: 'INFECT' });
      expect(infectedAdded).toBeGreaterThanOrEqual(1);
    }

    // Cure around an infected node
    const spreader = world.agents.find((a) => a.state === 'INFECTED')!;
    const cured = applyTool(world, { origin: { x: spreader.x, y: spreader.y }, tool: 'CURE' });
    expect(cured).toBeGreaterThanOrEqual(1);
    expect(spreader.state).toBe('RECOVERED');

    // OBSERVE never mutates the world
    expect(applyTool(world, { origin: { x: 10, y: 10 }, tool: 'OBSERVE' })).toBe(0);

    // Resizing keeps every agent within bounds
    resizeWorld(world, { width: 320, height: 300 });
    for (const a of world.agents) {
      expect(a.x).toBeGreaterThanOrEqual(12);
      expect(a.x).toBeLessThanOrEqual(308);
      expect(a.y).toBeGreaterThanOrEqual(12);
      expect(a.y).toBeLessThanOrEqual(288);
    }
  });

  it('is reproducible for the same seed and keeps agents inside the arena while moving', () => {
    const params = { emotionalPayload: 50, novelty: 50, visualProof: 50, echoChamberDensity: 90 };
    const a = createWorld({ size: { width: 500, height: 360 }, count: 40, seed: 7 });
    const b = createWorld({ size: { width: 500, height: 360 }, count: 40, seed: 7 });
    for (let i = 0; i < 200; i += 1) {
      stepWorld(a, params);
      stepWorld(b, params);
    }
    expect(measureWorld(a)).toEqual(measureWorld(b));
    for (const agent of a.agents) {
      expect(agent.x).toBeGreaterThanOrEqual(14);
      expect(agent.x).toBeLessThanOrEqual(486);
      expect(agent.y).toBeGreaterThanOrEqual(14);
      expect(agent.y).toBeLessThanOrEqual(346);
    }
  });

  it('keeps simulation speed identical at 60 Hz and 120 Hz and bounds catch-up after pauses', () => {
    const clock60 = createFixedClock();
    const clock120 = createFixedClock();

    let steps60 = 0;
    for (let f = 0; f <= 60; f += 1) {
      steps60 += consumeFixedSteps(clock60, { nowMs: f * 16, paused: false });
    }
    let steps120 = 0;
    for (let f = 0; f <= 120; f += 1) {
      steps120 += consumeFixedSteps(clock120, { nowMs: f * 8, paused: false });
    }
    expect(steps60).toBe(60);
    expect(steps120).toBe(60);

    // Huge 5-second background tab gap is capped by MAX_FRAME_DELTA_MS (6 steps max)
    const afterBackground = consumeFixedSteps(clock60, { nowMs: 6000, paused: false });
    expect(afterBackground).toBeLessThanOrEqual(6);

    // Pausing clears the clock so resuming does not jump ahead
    expect(consumeFixedSteps(clock60, { nowMs: 6016, paused: true })).toBe(0);
    expect(consumeFixedSteps(clock60, { nowMs: 9000, paused: false })).toBe(0);
  });
});

describe('ViralAnalysis (#379)', () => {
  it('renders an honest SEIR model notice, accurate initial R0 (4.10), and accessible controls', () => {
    renderVirality('en');

    expect(screen.getByRole('note')).toHaveTextContent(en.modelNotice);
    expect(screen.getByTestId('r-value-readout')).toHaveTextContent('4.10');

    // All 4 sliders are explicitly labeled
    expect(screen.getByLabelText(en.sim.params.emotional)).toHaveValue(String(DEFAULT_SIMULATION_PARAMS.emotionalPayload));
    expect(screen.getByLabelText(en.sim.params.novelty)).toHaveValue(String(DEFAULT_SIMULATION_PARAMS.novelty));
    expect(screen.getByLabelText(en.sim.params.visual)).toHaveValue(String(DEFAULT_SIMULATION_PARAMS.visualProof));
    expect(screen.getByLabelText(en.sim.params.echo)).toHaveValue(String(DEFAULT_SIMULATION_PARAMS.echoChamberDensity));

    // Toolbar controls have accessible names and pressed states
    const pauseBtn = screen.getByRole('button', { name: en.sim.actions.pause });
    fireEvent.click(pauseBtn);
    expect(screen.getByRole('button', { name: en.sim.actions.play })).toHaveAttribute('aria-pressed', 'true');

    const heatmapBtn = screen.getByRole('button', { name: en.sim.modes.heatmap });
    fireEvent.click(heatmapBtn);
    expect(heatmapBtn).toHaveAttribute('aria-pressed', 'true');

    const cureBtn = screen.getByRole('button', { name: en.sim.actions.cure });
    fireEvent.click(cureBtn);
    expect(cureBtn).toHaveAttribute('aria-pressed', 'true');

    // Intervention tools expose a keyboard-reachable apply action; Observe hides it
    const applyCure = screen.getByRole('button', { name: en.sim.actions.applyCure });
    expect(applyCure).toHaveTextContent(en.sim.actions.applyCureShort);
    fireEvent.click(applyCure);
    fireEvent.click(screen.getByRole('button', { name: en.sim.actions.infect }));
    expect(screen.getByRole('button', { name: en.sim.actions.applyInfect })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: en.sim.actions.observe }));
    expect(screen.queryByRole('button', { name: en.sim.actions.applyInfect })).toBeNull();
    expect(screen.queryByRole('button', { name: en.sim.actions.applyCure })).toBeNull();
  });

  it('applies scenario presets, supports undo/redo, and resets back to default R0', () => {
    renderVirality('en');

    fireEvent.click(screen.getByRole('button', { name: en.sim.scenarios.lockdown }));
    expect(screen.getByTestId('r-value-readout')).toHaveTextContent('2.50');

    fireEvent.click(screen.getByRole('button', { name: en.sim.actions.undo }));
    expect(screen.getByTestId('r-value-readout')).toHaveTextContent('4.10');

    fireEvent.click(screen.getByRole('button', { name: en.sim.actions.redo }));
    expect(screen.getByTestId('r-value-readout')).toHaveTextContent('2.50');

    fireEvent.click(screen.getByRole('button', { name: /Reset/i }));
    expect(screen.getByTestId('r-value-readout')).toHaveTextContent('4.10');
  });

  it('pauses a running simulation when reduced motion is enabled after mount', () => {
    const store = renderVirality('en');
    expect(screen.getByRole('button', { name: en.sim.actions.pause })).toHaveAttribute('aria-pressed', 'false');

    act(() => {
      store.dispatch(updateSetting({ key: 'reducedMotion', value: true }));
    });
    expect(screen.getByRole('button', { name: en.sim.actions.play })).toHaveAttribute('aria-pressed', 'true');
  });

  it('localizes cleanly in German', async () => {
    await i18n.changeLanguage('de');
    renderVirality('de');
    expect(screen.getByRole('note')).toHaveTextContent(de.modelNotice);
    expect(screen.getByLabelText(de.sim.params.emotional)).toBeInTheDocument();
  });
});
