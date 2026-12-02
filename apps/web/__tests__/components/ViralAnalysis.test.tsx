import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import undoable from 'redux-undo';
import i18n from '@/i18n/init';
import { ViralAnalysis } from '@/components/ViralAnalysis';
import {
  applyTool,
  createWorld,
  measureWorld,
  resizeWorld,
  stepWorld,
} from '@/components/virality/seirEngine';
import { LanguageProvider } from '@/contexts/LanguageContext';
import en from '@/locales/en/viralPage.json';
import de from '@/locales/de/viralPage.json';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import simulationReducer, { DEFAULT_SIMULATION_PARAMS } from '@/store/slices/simulationSlice';
import uiReducer from '@/store/slices/uiSlice';

function renderVirality(language: 'en' | 'de' = 'en') {
  const store = configureStore({
    reducer: {
      settings: settingsReducer,
      simulation: undoable(simulationReducer),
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
    const world = createWorld(600, 400, 80, 42);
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
      const infectedAdded = applyTool(world, target.x, target.y, 'INFECT');
      expect(infectedAdded).toBeGreaterThanOrEqual(1);
    }

    // Cure around an infected node
    const spreader = world.agents.find((a) => a.state === 'INFECTED')!;
    const cured = applyTool(world, spreader.x, spreader.y, 'CURE');
    expect(cured).toBeGreaterThanOrEqual(1);
    expect(spreader.state).toBe('RECOVERED');

    // Resizing keeps every agent within bounds
    resizeWorld(world, 320, 300);
    for (const a of world.agents) {
      expect(a.x).toBeGreaterThanOrEqual(12);
      expect(a.x).toBeLessThanOrEqual(308);
      expect(a.y).toBeGreaterThanOrEqual(12);
      expect(a.y).toBeLessThanOrEqual(288);
    }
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

  it('localizes cleanly in German', async () => {
    await i18n.changeLanguage('de');
    renderVirality('de');
    expect(screen.getByRole('note')).toHaveTextContent(de.modelNotice);
    expect(screen.getByLabelText(de.sim.params.emotional)).toBeInTheDocument();
  });
});
