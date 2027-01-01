// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { syncRegistration } from '../src/background/autoApply';
import { AutoApply } from '../src/popup/AutoApply';
import type { SiteAccess } from '../src/popup/autoApplyAccess';
import { stubStorage } from './fakeStorage';

const profile = (hostname: string, enabled = true) => ({
  hostname,
  enabled,
  rules: [{ selector: 'p', declarations: { display: 'none' } }],
  updatedAt: 1,
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('syncRegistration', () => {
  type Script = { id: string; matches: string[] };
  let registered: Script[];
  const put = (scripts: Script[]) => {
    registered = [
      ...registered.filter((old) => !scripts.some((script) => script.id === old.id)),
      ...scripts,
    ];
    return Promise.resolve();
  };
  const scripting = {
    getRegisteredContentScripts: vi.fn(({ ids }: { ids: string[] }) =>
      Promise.resolve(registered.filter((script) => ids.includes(script.id))),
    ),
    registerContentScripts: vi.fn(put),
    updateContentScripts: vi.fn(put),
    unregisterContentScripts: vi.fn(({ ids }: { ids: string[] }) => {
      registered = registered.filter((script) => !ids.includes(script.id));
      return Promise.resolve();
    }),
  };

  function setup(profiles: ReturnType<typeof profile>[], allowed: string[]) {
    const data = stubStorage(
      Object.fromEntries(profiles.map((item) => [`profile:${item.hostname}`, item])),
    );
    const permissions = {
      contains: ({ origins }: { origins: string[] }) =>
        Promise.resolve(origins.every((origin) => allowed.includes(origin))),
    };
    vi.stubGlobal('chrome', { ...chrome, scripting, permissions });
    return data;
  }

  beforeEach(() => {
    registered = [];
  });

  it('adds the guard for protected sites only', async () => {
    const data = setup([profile('a.test')], ['*://a.test/*', '*://b.test/*']);
    data.set('protect:b.test', { enabled: true });

    await syncRegistration();

    expect(registered).toMatchObject([
      { id: 'layzen-layouts', matches: ['*://a.test/*', '*://b.test/*'] },
      { id: 'layzen-guard', matches: ['*://b.test/*'], world: 'MAIN' },
    ]);
  });

  it('runs the content script on dark mode sites, without the guard', async () => {
    const data = setup([], ['*://a.test/*', '*://b.test/*']);
    data.set('dark:a.test', { enabled: true });
    data.set('dark:b.test', { enabled: false });

    await syncRegistration();

    expect(registered).toMatchObject([{ id: 'layzen-layouts', matches: ['*://a.test/*'] }]);
    expect(registered).toHaveLength(1);
  });

  it('registers only sites with an enabled layout and permission', async () => {
    setup(
      [profile('a.test'), profile('b.test'), profile('c.test', false)],
      ['*://a.test/*', '*://c.test/*', '*://d.test/*'],
    );

    await syncRegistration();

    expect(registered).toMatchObject([{ matches: ['*://a.test/*'] }]);
  });

  it('hides adverts everywhere only with the switch on and access to all sites', async () => {
    const query = vi.fn(() => Promise.resolve([]));
    const data = setup([], ['*://*/*']);
    vi.stubGlobal('chrome', { ...chrome, tabs: { query } });
    await syncRegistration();
    expect(registered).toEqual([]);

    data.set('adblock', { enabled: true });
    await syncRegistration();
    expect(registered).toMatchObject([{ id: 'layzen-hide', matches: ['*://*/*'], allFrames: true }]);
    expect(query).toHaveBeenCalledTimes(1);
  });

  it('updates the registration and removes it when no site qualifies', async () => {
    const data = setup([profile('a.test')], ['*://a.test/*', '*://b.test/*']);
    await syncRegistration();

    data.set('profile:b.test', profile('b.test'));
    await syncRegistration();
    expect(registered).toMatchObject([{ matches: ['*://a.test/*', '*://b.test/*'] }]);

    data.clear();
    await syncRegistration();
    expect(registered).toEqual([]);
  });
});

describe('AutoApply', () => {
  const access = (allowed: boolean): SiteAccess => ({
    isAllowed: vi.fn(() => Promise.resolve(allowed)),
    allow: vi.fn(() => Promise.resolve(true)),
    revoke: vi.fn(() => Promise.resolve(true)),
  });
  const ON = 'Apply automatically on this site';
  const OFF = 'Stop applying automatically';

  it('asks for access to the current site', async () => {
    const site = access(false);
    render(<AutoApply hostname="a.test" access={site} />);

    fireEvent.click(await screen.findByRole('button', { name: ON }));

    expect(site.allow).toHaveBeenCalledWith('a.test');
    expect(await screen.findByRole('button', { name: OFF })).toBeDefined();
  });

  it('gives access back', async () => {
    const site = access(true);
    render(<AutoApply hostname="a.test" access={site} />);

    fireEvent.click(await screen.findByRole('button', { name: OFF }));

    expect(site.revoke).toHaveBeenCalledWith('a.test');
    expect(await screen.findByRole('button', { name: ON })).toBeDefined();
  });

  it('says when access cannot be changed', async () => {
    const site = { ...access(false), allow: () => Promise.reject(new Error('invalid')) };
    render(<AutoApply hostname="a.test" access={site} />);

    fireEvent.click(await screen.findByRole('button', { name: ON }));

    expect(await screen.findByText(/can’t be changed here/)).toBeDefined();
  });
});
