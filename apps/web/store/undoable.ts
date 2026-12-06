import type { Reducer, UnknownAction } from '@reduxjs/toolkit';

export interface HistoryState<S> {
  past: S[];
  present: S;
  future: S[];
}

export interface UndoableOptions {
  /** Maximum number of past snapshots retained. */
  limit?: number;
  /** Action types that update `present` in place without recording a history step. */
  excludeTypes?: readonly string[];
}

export const UNDO_ACTION_TYPE = 'history/undo';
export const REDO_ACTION_TYPE = 'history/redo';

export const HistoryActions = {
  undo: (): UnknownAction => ({ type: UNDO_ACTION_TYPE }),
  redo: (): UnknownAction => ({ type: REDO_ACTION_TYPE }),
} as const;

function applyUndo<S>(state: HistoryState<S>): HistoryState<S> {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future],
  };
}

function applyRedo<S>(state: HistoryState<S>): HistoryState<S> {
  if (state.future.length === 0) return state;
  const [next, ...remainingFuture] = state.future;
  return {
    past: [...state.past, state.present],
    present: next,
    future: remainingFuture,
  };
}

function appendPast<S>(past: S[], snapshot: S, limit: number): S[] {
  const next = [...past, snapshot];
  return next.length > limit ? next.slice(next.length - limit) : next;
}

/**
 * First-party typed undo/redo reducer enhancer replacing `redux-undo` (#237).
 * Preserves `{ past, present, future }` semantics with bounded history and excluded actions.
 */
export function undoable<S>(
  reducer: Reducer<S, UnknownAction>,
  options: UndoableOptions = {},
): Reducer<HistoryState<S>, UnknownAction> {
  const limit = Number.isFinite(options.limit) ? Math.max(1, Math.floor(options.limit as number)) : 50;
  const excluded = new Set(options.excludeTypes ?? []);

  return (state, action) => {
    if (state === undefined) {
      return { past: [], present: reducer(undefined, action), future: [] };
    }
    if (action.type === UNDO_ACTION_TYPE) return applyUndo(state);
    if (action.type === REDO_ACTION_TYPE) return applyRedo(state);

    const nextPresent = reducer(state.present, action);
    if (Object.is(nextPresent, state.present)) return state;
    if (excluded.has(action.type)) return { ...state, present: nextPresent };

    return {
      past: appendPast(state.past, state.present, limit),
      present: nextPresent,
      future: [],
    };
  };
}
