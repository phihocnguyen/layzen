import { afterEach, describe, expect, it, vi } from 'vitest';

import type { SiteProfile } from '../src/shared/types';
import { migrate } from '../src/storage/migrate';
import { deleteProfile, getProfile, listProfiles, saveProfile } from '../src/storage/profiles';
import { getSettings, updateSettings } from '../src/storage/settings';
import { stubStorage } from './fakeStorage';

const profile: SiteProfile = {
  hostname: 'example.com',
  enabled: true,
  rules: [{ selector: '#ad', declarations: { display: 'none' } }],
  updatedAt: 1,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('settings', () => {
  it.each([{}, { settings: 'damaged' }, { settings: { enabled: 'yes' } }])(
    'falls back to the defaults for %j',
    async (stored) => {
      stubStorage(stored);
      await expect(getSettings()).resolves.toEqual({ enabled: true });
    },
  );

  it('saves changes in the order they were made', async () => {
    stubStorage();

    await Promise.all([updateSettings({ enabled: false }), updateSettings({})]);

    await expect(getSettings()).resolves.toEqual({ enabled: false });
  });
});

describe('profiles', () => {
  it('saves and loads a profile, ignoring the case of the hostname', async () => {
    stubStorage();

    await saveProfile({ ...profile, hostname: 'Example.COM' });

    await expect(getProfile('EXAMPLE.com')).resolves.toEqual(profile);
  });

  it('lists valid profiles by hostname and skips damaged ones', async () => {
    stubStorage({ 'profile:broken': { hostname: 'broken' }, settings: { enabled: true } });
    await saveProfile({ ...profile, hostname: 'z.test' });
    await saveProfile({ ...profile, hostname: 'a.test' });

    const hostnames = (await listProfiles()).map((item) => item.hostname);

    expect(hostnames).toEqual(['a.test', 'z.test']);
    await expect(getProfile('broken')).resolves.toBeNull();
  });

  it('deletes only the named profile', async () => {
    const data = stubStorage();
    await saveProfile(profile);
    await saveProfile({ ...profile, hostname: 'other.test' });

    await deleteProfile('example.com');

    expect([...data.keys()]).toEqual(['profile:other.test']);
  });

  it.each([
    { ...profile, hostname: '' },
    { ...profile, rules: [{ selector: ' ', declarations: {} }] },
    { ...profile, rules: [{ selector: 'p', declarations: { color: 1 } }] },
    { ...profile, updatedAt: Number.NaN },
  ])('refuses to save an invalid profile', async (invalid) => {
    const data = stubStorage();

    await expect(saveProfile(invalid as SiteProfile)).rejects.toThrow('Invalid site profile.');
    expect(data.size).toBe(0);
  });
});

describe('migrate', () => {
  it('records the latest version on a new install', async () => {
    const data = stubStorage();
    const step = vi.fn(() => Promise.resolve());

    await migrate([step]);

    expect(data.get('schemaVersion')).toBe(2);
    expect(step).not.toHaveBeenCalled();
  });

  it('runs only the steps that are still needed, in order', async () => {
    const data = stubStorage({ schemaVersion: 2 });
    const calls: string[] = [];
    const step = (name: string) => () => {
      calls.push(name);
      return Promise.resolve();
    };

    await migrate([step('1-2'), step('2-3'), step('3-4')]);

    expect(calls).toEqual(['2-3', '3-4']);
    expect(data.get('schemaVersion')).toBe(4);
  });

  it('keeps the last completed version when a step fails', async () => {
    const data = stubStorage({ schemaVersion: 1 });

    await expect(
      migrate([() => Promise.resolve(), () => Promise.reject(new Error('failed'))]),
    ).rejects.toThrow('failed');
    expect(data.get('schemaVersion')).toBe(2);
  });

  it('leaves data from a newer version alone', async () => {
    const data = stubStorage({ schemaVersion: 9 });

    await migrate();

    expect(data.get('schemaVersion')).toBe(9);
  });
});
