import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { persistLayout, type Layout } from '../src/content/persistLayout';
import { createSession, type Session } from '../src/editor/session';
import type { SiteProfile, StyleRule } from '../src/shared/types';
import { stubStorage } from './fakeStorage';

const rule: StyleRule = { selector: 'p', declarations: { display: 'none' } };
const profile: SiteProfile = { hostname: 'a.test', enabled: true, rules: [rule], updatedAt: 1 };
const engine = {
  apply: (rules: readonly StyleRule[]) => ({ applied: [...rules], rejected: [] }),
  clear: () => undefined,
};

let data: Map<string, unknown>;
let session: Session;
let layout: Layout;

function start(initial: Record<string, unknown> = {}): void {
  data = stubStorage(initial);
  session = createSession(engine);
  layout = persistLayout(session, 'a.test');
}
const saved = () => (data.get('profile:a.test') as SiteProfile | undefined)?.rules;
// `sync` waits its turn behind any writes still in progress.
const settled = () => layout.sync();

beforeEach(() => {
  start();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('persistLayout', () => {
  it('saves changes, including undo', async () => {
    session.set('p', { display: 'none' });
    session.set('a', { opacity: '0.5' });
    await settled();
    expect(saved()).toHaveLength(2);

    session.undo();
    await settled();
    expect(saved()).toEqual([rule]);
  });

  it('removes the profile when everything is reset', async () => {
    session.set('p', { display: 'none' });
    session.reset();
    await settled();

    expect(data.size).toBe(0);
  });

  it('restores a saved layout without rewriting it or offering to undo it', async () => {
    start({ 'profile:a.test': profile });

    await layout.sync();

    expect(session.getState()).toMatchObject({ rules: [rule], canUndo: false });
    expect(data.get('profile:a.test')).toEqual(profile);
  });

  it('keeps the history when storage has not changed', async () => {
    session.set('p', { display: 'none' });

    await layout.sync();

    expect(session.getState().canUndo).toBe(true);
  });

  it('keeps the history although storage reorders keys', async () => {
    session.set('p', { width: '1px', height: '1px' });
    await settled();

    expect(session.getState().canUndo).toBe(true);
  });

  it('picks up a change made elsewhere', async () => {
    session.set('p', { display: 'none' });
    await settled();

    data.delete('profile:a.test');
    await layout.sync();

    expect(session.getState().rules).toEqual([]);
  });

  it('keeps the saved layout when stopped before discarding', async () => {
    session.set('p', { display: 'none' });

    layout.stop();
    session.discard();
    await settled();

    expect(saved()).toEqual([rule]);
  });

  it('shows a disabled layout only while it is being edited', async () => {
    start({ 'profile:a.test': { ...profile, enabled: false } });

    await layout.sync();
    expect(session.getState().rules).toEqual([]);

    await layout.sync(true);
    session.set('a', { opacity: '0.5' });
    await settled();
    expect(data.get('profile:a.test')).toMatchObject({ enabled: true, rules: [rule, {}] });
  });

  it('keeps unsaved changes and saves them later when storage fails', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const set = vi.spyOn(chrome.storage.local, 'set').mockRejectedValueOnce(new Error('full'));

    session.set('p', { display: 'none' });
    await settled();

    expect(error).toHaveBeenCalledOnce();
    expect(session.getState().rules).toEqual([rule]);
    expect(saved()).toEqual([rule]);
    set.mockRestore();
    error.mockRestore();
  });
});
