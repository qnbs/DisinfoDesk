import { describe, expect, it } from 'vitest';
import type { UnknownAction } from '@reduxjs/toolkit';
import { HistoryActions, undoable } from '@/store/undoable';

interface CounterState {
  value: number;
}

const counterReducer = (state: CounterState = { value: 0 }, action: UnknownAction): CounterState => {
  if (action.type === 'inc') return { value: state.value + 1 };
  if (action.type === 'reset') return { value: 0 };
  return state;
};

describe('undoable history reducer enhancer', () => {
  it('initializes with empty past/future and records undoable changes', () => {
    const reducer = undoable(counterReducer, { limit: 3, excludeTypes: ['reset'] });
    const s0 = reducer(undefined, { type: '@@INIT' });
    expect(s0).toEqual({ past: [], present: { value: 0 }, future: [] });

    // No-op actions return the exact same state reference
    expect(reducer(s0, { type: 'unknown' })).toBe(s0);
    expect(reducer(s0, HistoryActions.undo())).toBe(s0);
    expect(reducer(s0, HistoryActions.redo())).toBe(s0);

    const s1 = reducer(s0, { type: 'inc' });
    const s2 = reducer(s1, { type: 'inc' });
    expect(s2).toEqual({
      past: [{ value: 0 }, { value: 1 }],
      present: { value: 2 },
      future: [],
    });

    const u1 = reducer(s2, HistoryActions.undo());
    expect(u1).toEqual({
      past: [{ value: 0 }],
      present: { value: 1 },
      future: [{ value: 2 }],
    });

    const r1 = reducer(u1, HistoryActions.redo());
    expect(r1).toEqual(s2);

    // A new mutation after undo clears the redo stack
    const branched = reducer(u1, { type: 'inc' });
    expect(branched.future).toEqual([]);
    expect(branched.present).toEqual({ value: 2 });
  });

  it('enforces the configured history limit, falls back on NaN, and updates excluded actions in place', () => {
    const reducer = undoable(counterReducer, { limit: 2.9, excludeTypes: ['reset'] });
    let state = reducer(undefined, { type: '@@INIT' });
    state = reducer(state, { type: 'inc' });
    state = reducer(state, { type: 'inc' });
    state = reducer(state, { type: 'inc' });
    expect(state.past).toEqual([{ value: 1 }, { value: 2 }]);
    expect(state.present).toEqual({ value: 3 });

    // Undo once so future is populated, then run excluded reset and verify past/future stay intact
    const undone = reducer(state, HistoryActions.undo());
    expect(undone.future).toEqual([{ value: 3 }]);
    const reset = reducer(undone, { type: 'reset' });
    expect(reset.past).toEqual([{ value: 1 }]);
    expect(reset.present).toEqual({ value: 0 });
    expect(reset.future).toEqual([{ value: 3 }]);

    // Non-finite limits fall back to bounded default (50)
    const fallback = undoable(counterReducer, { limit: Number.NaN });
    let bounded = fallback(undefined, { type: '@@INIT' });
    for (let i = 0; i < 60; i += 1) bounded = fallback(bounded, { type: 'inc' });
    expect(bounded.past).toHaveLength(50);
  });
});
