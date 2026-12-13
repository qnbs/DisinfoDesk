/** EarthGlobe pointer lifecycle, touch reach persistence across repaints, and narrow-canvas tooltip clamping (#383). */
import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EarthGlobe } from '@/components/dashboard/EarthGlobe';
import * as globeRender from '@/components/dashboard/globeRender';
import settingsReducer from '@/store/slices/settingsSlice';

const ENTRY: globeRender.GlobeEntry = { id: 'berlin', tier: 'high', place: { lat: 0, lon: 0 } };
const EMPTY_RELATIONS = new Map<string, readonly string[]>();

function mockCanvasContext(): CanvasRenderingContext2D {
  return new Proxy({} as CanvasRenderingContext2D, {
    get: (_target, key) => key === 'createRadialGradient'
      ? () => ({ addColorStop: () => undefined } as unknown as CanvasGradient)
      : () => undefined,
    set: () => true,
  });
}

function makeRect(width: number, height: number): DOMRect {
  return {
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: width,
    bottom: height,
    width,
    height,
    toJSON: () => ({}),
  };
}

function dispatchPointer(
  target: Element,
  type: 'pointerdown' | 'pointermove' | 'pointerleave' | 'pointercancel',
  init: { clientX?: number; clientY?: number; pointerType?: string } = {},
): void {
  const event = new MouseEvent(type, {
    bubbles: type !== 'pointerleave',
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0,
  });
  Object.defineProperty(event, 'pointerType', { value: init.pointerType ?? 'mouse' });
  fireEvent(target, event);
}

function mountGlobe(width: number, height: number) {
  const rect = makeRect(width, height);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect);
  const store = configureStore({ reducer: { settings: settingsReducer } });
  render(
    <Provider store={store}>
      <EarthGlobe
        entries={[ENTRY]}
        relations={EMPTY_RELATIONS}
        label="Catalog globe"
        renderTip={(id) => <span data-testid="globe-tip">{id}</span>}
        onPick={vi.fn()}
      />
    </Provider>,
  );
  return screen.getByRole('img', { name: 'Catalog globe' });
}

describe('EarthGlobe pointer lifecycle', () => {
  let queuedFrame: FrameRequestCallback | null = null;
  let now = 100;

  beforeEach(() => {
    queuedFrame = null;
    now = 100;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      queuedFrame = callback;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
      queuedFrame = null;
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(mockCanvasContext());
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  function stepFrame(deltaMs: number): void {
    now += deltaMs;
    const callback = queuedFrame;
    queuedFrame = null;
    act(() => {
      callback?.(now);
    });
  }

  it('preserves the 22px touch hit radius across consecutive animation repaints and clears on cancel/leave', () => {
    const drawSpy = vi.spyOn(globeRender, 'drawGlobe');
    const canvas = mountGlobe(640, 400);
    const firstHit = drawSpy.mock.results[0]?.value?.[0] as globeRender.Hit | undefined;
    expect(firstHit).toBeDefined();

    // 18px away: outside mouse reach (14px), inside touch reach (22px).
    const touchX = (firstHit?.x ?? 0) + 18;
    const touchY = firstHit?.y ?? 0;

    act(() => {
      dispatchPointer(canvas, 'pointerdown', { clientX: touchX, clientY: touchY, pointerType: 'touch' });
      dispatchPointer(canvas, 'pointermove', { clientX: touchX, clientY: touchY, pointerType: 'touch' });
    });
    expect(screen.getByTestId('globe-tip')).toHaveTextContent('berlin');

    // Consecutive 30fps frames must preserve the touch tooltip instead of snapping back to 14px.
    stepFrame(40);
    expect(screen.getByTestId('globe-tip')).toHaveTextContent('berlin');
    stepFrame(40);
    expect(screen.getByTestId('globe-tip')).toHaveTextContent('berlin');
    stepFrame(40);
    expect(screen.getByTestId('globe-tip')).toHaveTextContent('berlin');

    // Mouse at the same 18px offset does not qualify (mouse reach remains 14px).
    act(() => {
      dispatchPointer(canvas, 'pointermove', { clientX: touchX, clientY: touchY, pointerType: 'mouse' });
    });
    expect(screen.queryByTestId('globe-tip')).toBeNull();

    // Touch re-acquires, then pointercancel clears and subsequent frames stay clear.
    act(() => {
      dispatchPointer(canvas, 'pointermove', { clientX: touchX, clientY: touchY, pointerType: 'touch' });
    });
    expect(screen.getByTestId('globe-tip')).toHaveTextContent('berlin');

    act(() => {
      dispatchPointer(canvas, 'pointercancel', { pointerType: 'touch' });
    });
    expect(screen.queryByTestId('globe-tip')).toBeNull();

    stepFrame(40);
    expect(screen.queryByTestId('globe-tip')).toBeNull();
  });

  it('constrains tooltip width and centers position inside a narrow 180px canvas', () => {
    const drawSpy = vi.spyOn(globeRender, 'drawGlobe');
    const canvas = mountGlobe(180, 300);
    const hit = drawSpy.mock.results[0]?.value?.[0] as globeRender.Hit | undefined;
    expect(hit).toBeDefined();

    act(() => {
      dispatchPointer(canvas, 'pointermove', { clientX: hit?.x ?? 0, clientY: hit?.y ?? 0, pointerType: 'touch' });
    });

    const tip = screen.getByTestId('globe-tip').parentElement as HTMLElement;
    expect(tip.className).toContain('max-w-[calc(100%-1.5rem)]');
    expect(tip.style.left).toBe('90px');
  });
});
