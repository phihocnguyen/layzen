import { mergeRule } from '../customization/operations';
import type { StyleEngine } from '../customization/styleEngine';
import type { StyleRule } from '../shared/types';

const HISTORY_LIMIT = 100;
// Color pickers report every movement, which should still undo as one step.
const CONTINUOUS = new Set(['color', 'background-color']);
const CONTINUOUS_WINDOW_MS = 1000;

export interface SessionState {
  rules: readonly StyleRule[];
  canUndo: boolean;
  canRedo: boolean;
  /** Rises when rules change by other means than editing, so inputs can reread them. */
  revision: number;
}

/** The changes made to one page. It outlives the editor, so closing it keeps them. */
export interface Session {
  getState: () => SessionState;
  subscribe: (listener: () => void) => () => void;
  /** Replaces everything with saved rules, which starts a new history. */
  load: (rules: readonly StyleRule[]) => void;
  /** Returns what the style engine refused. */
  set: (selector: string, declarations: Record<string, string>) => string[];
  unset: (selector: string, property: string) => string[];
  /** Adds several rules as one step, for templates. */
  merge: (rules: readonly StyleRule[]) => string[];
  undo: () => void;
  redo: () => void;
  /** Removes the changes to one element, or to all. It can be undone. */
  reset: (selector?: string) => void;
  /** Restores the page's own styles and forgets the changes and their history. */
  discard: () => void;
}

export function createSession(engine: StyleEngine): Session {
  let past: (readonly StyleRule[])[] = [];
  let future: (readonly StyleRule[])[] = [];
  let state: SessionState = { rules: [], canUndo: false, canRedo: false, revision: 0 };
  let lastContinuous: { key: string; time: number } | null = null;
  const listeners = new Set<() => void>();

  function publish(rules: readonly StyleRule[], revision = state.revision): void {
    state = { rules, canUndo: past.length > 0, canRedo: future.length > 0, revision };
    listeners.forEach((listener) => {
      listener();
    });
  }

  function commit(next: readonly StyleRule[], continuousKey: string | null = null): string[] {
    const { applied, rejected } = engine.apply(next);
    if (JSON.stringify(applied) === JSON.stringify(state.rules)) return rejected;

    const now = Date.now();
    const continues =
      continuousKey !== null &&
      lastContinuous?.key === continuousKey &&
      now - lastContinuous.time < CONTINUOUS_WINDOW_MS;
    if (!continues) past = [...past, state.rules].slice(-HISTORY_LIMIT);
    lastContinuous = continuousKey === null ? null : { key: continuousKey, time: now };
    future = [];
    publish(applied);
    return rejected;
  }

  /** Shows rules taken from the history. */
  function restore(rules: readonly StyleRule[]): void {
    lastContinuous = null;
    engine.apply(rules);
    publish(rules, state.revision + 1);
  }

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    load: (rules) => {
      past = [];
      future = [];
      lastContinuous = null;
      publish(engine.apply(rules).applied, state.revision + 1);
    },
    set: (selector, declarations) => {
      const [property = '', ...others] = Object.keys(declarations);
      const continuous = others.length === 0 && CONTINUOUS.has(property);
      return commit(
        mergeRule(state.rules, selector, declarations),
        continuous ? `${selector} ${property}` : null,
      );
    },
    merge: (rules) =>
      commit(
        rules.reduce(
          (merged, rule) => mergeRule(merged, rule.selector, rule.declarations),
          state.rules,
        ),
      ),
    unset: (selector, property) =>
      commit(
        state.rules.map((rule) => {
          if (rule.selector !== selector) return rule;
          const declarations = Object.fromEntries(
            Object.entries(rule.declarations).filter(([name]) => name !== property),
          );
          return { selector, declarations };
        }),
      ),
    undo: () => {
      const previous = past.at(-1);
      if (!previous) return;
      past = past.slice(0, -1);
      future = [...future, state.rules];
      restore(previous);
    },
    redo: () => {
      const next = future.at(-1);
      if (!next) return;
      future = future.slice(0, -1);
      past = [...past, state.rules];
      restore(next);
    },
    reset: (selector) => {
      const remaining =
        selector === undefined ? [] : state.rules.filter((rule) => rule.selector !== selector);
      if (remaining.length === state.rules.length) return;
      past = [...past, state.rules].slice(-HISTORY_LIMIT);
      future = [];
      restore(remaining);
    },
    discard: () => {
      past = [];
      future = [];
      lastContinuous = null;
      engine.clear();
      publish([], state.revision + 1);
    },
  };
}
