import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@/i18n/init';
import { HoldButton } from '@/components/settings/SettingsPrimitives';

const onComplete = vi.fn();
const button = () => screen.getByRole('button');
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  onComplete.mockReset();
  render(<HoldButton label="Delete" onComplete={onComplete} />);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe.each([
  ['mouse', () => fireEvent.mouseDown(button()), () => fireEvent.mouseUp(button())],
  ['touch', () => fireEvent.touchStart(button()), () => fireEvent.touchEnd(button())],
  ['Enter', () => fireEvent.keyDown(button(), { key: 'Enter' }), () => fireEvent.keyUp(button(), { key: 'Enter' })],
  ['space', () => fireEvent.keyDown(button(), { key: ' ' }), () => fireEvent.keyUp(button(), { key: ' ' })],
])('HoldButton with %s', (_label, press, release) => {
  it('acts once after one second', () => {
    press();
    wait(980);
    expect(onComplete).not.toHaveBeenCalled();
    wait(20);
    expect(onComplete).toHaveBeenCalledTimes(1);
    wait(5000);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('does nothing if it is released early', () => {
    press();
    wait(900);
    release();
    wait(5000);
    expect(onComplete).not.toHaveBeenCalled();
    expect(button().textContent).toContain('Delete');
  });

  it('can be used again, and never claims that something was done', () => {
    for (const times of [1, 2]) {
      press();
      wait(1000);
      release();
      expect(onComplete).toHaveBeenCalledTimes(times);
      expect(button().textContent).toContain('Delete');
    }
  });
});

describe('HoldButton', () => {
  it('ignores other keys and key repeat', () => {
    fireEvent.keyDown(button(), { key: 'a' });
    wait(2000);
    expect(onComplete).not.toHaveBeenCalled();
    for (let i = 0; i < 5; i += 1) fireEvent.keyDown(button(), { key: 'Enter' });
    wait(1000);
    expect(onComplete).toHaveBeenCalledTimes(1);
    // A key that is still held keeps sending events.
    for (let i = 0; i < 5; i += 1) fireEvent.keyDown(button(), { key: 'Enter', repeat: true });
    wait(2000);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it.each(['blur', 'mouseLeave'] as const)('stops on %s', (event) => {
    fireEvent.mouseDown(button());
    wait(500);
    fireEvent[event](button());
    wait(2000);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('stops when it disappears', () => {
    fireEvent.mouseDown(button());
    cleanup();
    wait(2000);
    expect(onComplete).not.toHaveBeenCalled();
  });
});
