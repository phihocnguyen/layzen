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
  let registered: { matches: string[] }[];
  const scripting = {
    getRegisteredContentScripts: vi.fn(() => Promise.resolve(registered)),
    registerContentScripts: vi.fn((scripts: { matches: string[] }[]) => {
      registered = scripts;
      return Promise.resolve();
    }),
    updateContentScripts: vi.fn((scripts: { matches: string[] }[]) => {
      registered = scripts;
      return Promise.resolve();
    }),
    unregisterContentScripts: vi.fn(() => {
      registered = [];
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

  it('registers only sites with an enabled layout and permission', async () => {
    setup(
      [profile('a.test'), profile('b.test'), profile('c.test', false)],
      ['*://a.test/*', '*://c.test/*', '*://d.test/*'],
    );

    await syncRegistration();

    expect(registered).toMatchObject([{ matches: ['*://a.test/*'] }]);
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
