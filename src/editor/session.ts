import { mergeRule } from '../customization/operations';
import type { StyleEngine } from '../customization/styleEngine';
import type { StyleRule } from '../shared/types';

/** The changes made to one page. It outlives the editor, so closing it keeps them. */
export interface Session {
  getRules: () => readonly StyleRule[];
  subscribe: (listener: () => void) => () => void;
  /** Returns what the style engine refused. */
  set: (selector: string, declarations: Record<string, string>) => string[];
  unset: (selector: string, property: string) => string[];
  /** Restores the page's own styles and forgets the changes. */
  discard: () => void;
}

export function createSession(engine: StyleEngine): Session {
  let rules: readonly StyleRule[] = [];
  const listeners = new Set<() => void>();

  function notify(): void {
    listeners.forEach((listener) => {
      listener();
    });
  }

  function commit(next: readonly StyleRule[]): string[] {
    const { applied, rejected } = engine.apply(next);
    rules = applied;
    notify();
    return rejected;
  }

  return {
    getRules: () => rules,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    set: (selector, declarations) => commit(mergeRule(rules, selector, declarations)),
    unset: (selector, property) =>
      commit(
        rules.map((rule) => {
          if (rule.selector !== selector) return rule;
          const declarations = Object.fromEntries(
            Object.entries(rule.declarations).filter(([name]) => name !== property),
          );
          return { selector, declarations };
        }),
      ),
    discard: () => {
      engine.clear();
      rules = [];
      notify();
    },
  };
}
