import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createSession, type Session } from '../src/editor/session';
import { historyShortcut } from '../src/editor/shortcuts';
import type { StyleRule } from '../src/shared/types';

const apply = vi.fn((rules: readonly StyleRule[]) => ({
  applied: rules.filter((rule) => Object.keys(rule.declarations).length > 0),
  rejected: [],
}));
let session: Session;

beforeEach(() => {
  vi.useFakeTimers();
  session = createSession({ apply, clear: vi.fn() });
});
afterEach(() => {
  vi.useRealTimers();
  apply.mockClear();
});

const rules = () => session.getState().rules;
const color = (value: string) => [{ selector: 'p', declarations: { color: value } }];

describe('session history', () => {
  it('steps back and forward, applying each state to the page', () => {
    session.set('p', { display: 'none' });
    session.set('a', { opacity: '0.5' });

    session.undo();
    expect(rules()).toHaveLength(1);
    expect(apply).toHaveBeenLastCalledWith(rules());
    session.undo();
    expect(rules()).toEqual([]);
    expect(session.getState()).toMatchObject({ canUndo: false, canRedo: true, revision: 2 });

    session.redo();
    session.redo();
    expect(rules()).toHaveLength(2);
    expect(session.getState()).toMatchObject({ canUndo: true, canRedo: false });
  });

  it('drops the redo steps after a new change', () => {
    session.set('p', { display: 'none' });
    session.undo();

    session.set('p', { opacity: '0.5' });

    expect(session.getState().canRedo).toBe(false);
  });

  it('records nothing for a change that changes nothing', () => {
    session.set('p', { display: 'none' });
    session.set('p', { display: 'none' });

    session.undo();

    expect(session.getState().canUndo).toBe(false);
  });

  it('treats a color being dragged as one step, and a later pick as another', () => {
    session.set('p', { color: '#111111' });
    session.set('p', { color: '#222222' });
    vi.advanceTimersByTime(2000);
    session.set('p', { color: '#333333' });

    session.undo();
    expect(rules()).toEqual(color('#222222'));
    session.undo();
    expect(rules()).toEqual([]);
  });

  it('resets one element or all of them, and either can be undone', () => {
    session.set('p', { display: 'none' });
    session.set('a', { opacity: '0.5' });

    session.reset('p');
    expect(rules().map((rule) => rule.selector)).toEqual(['a']);
    session.reset();
    expect(rules()).toEqual([]);

    session.undo();
    session.undo();
    expect(rules()).toHaveLength(2);
  });

  it('ignores a reset with nothing to remove', () => {
    session.reset();
    session.reset('p');

    expect(session.getState().canUndo).toBe(false);
  });

  it('forgets the history when discarded', () => {
    session.set('p', { display: 'none' });

    session.discard();

    expect(session.getState()).toMatchObject({ rules: [], canUndo: false, canRedo: false });
  });
});

describe('historyShortcut', () => {
  const press = (key: string, modifiers: Partial<KeyboardEvent> = { ctrlKey: true }) =>
    historyShortcut({ key, ...modifiers } as KeyboardEvent);

  it('recognizes undo and redo', () => {
    expect(press('z')).toBe('undo');
    expect(press('z', { metaKey: true })).toBe('undo');
    expect(press('Z', { ctrlKey: true, shiftKey: true })).toBe('redo');
    expect(press('y')).toBe('redo');
  });

  it('ignores other keys', () => {
    expect(press('z', {})).toBeNull();
    expect(press('z', { ctrlKey: true, altKey: true })).toBeNull();
    expect(press('x')).toBeNull();
  });
});
