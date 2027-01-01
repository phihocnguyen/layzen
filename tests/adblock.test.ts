import { afterEach, describe, expect, it, vi } from 'vitest';

import { RULESETS, setRemoval, syncAdblock } from '../src/background/adblock';
import manifest from '../public/manifest.json';
import { getAdblock, isExcluded, saveAdblock } from '../src/storage/adblock';
import { stubStorage } from './fakeStorage';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('syncAdblock', () => {
  it('follows the switch, which starts off', async () => {
    stubStorage();
    const updateEnabledRulesets = vi.fn(() => Promise.resolve());
    const updateDynamicRules = () => Promise.resolve();
    vi.stubGlobal('chrome', {
      ...chrome,
      declarativeNetRequest: { updateEnabledRulesets, updateDynamicRules },
    });

    await syncAdblock();
    expect(updateEnabledRulesets).toHaveBeenLastCalledWith({ disableRulesetIds: RULESETS });

    await saveAdblock({ enabled: true });
    await syncAdblock();
    expect(updateEnabledRulesets).toHaveBeenLastCalledWith({ enableRulesetIds: RULESETS });
  });

  it('lets an excluded site through before reloading it', async () => {
    stubStorage({ adblock: { enabled: true } });
    const calls: string[] = [];
    const updateDynamicRules = vi.fn(() => {
      calls.push('rules');
      return Promise.resolve();
    });
    const reload = vi.fn(() => {
      calls.push('reload');
      return Promise.resolve();
    });
    vi.stubGlobal('chrome', {
      ...chrome,
      tabs: { reload },
      scripting: { getRegisteredContentScripts: () => Promise.resolve([]) },
      permissions: { contains: () => Promise.resolve(false) },
      declarativeNetRequest: { updateDynamicRules, updateEnabledRulesets: () => Promise.resolve() },
    });

    await setRemoval({ tabId: 3, hostname: 'a.test', scope: 'site', on: false });
    expect(calls).toEqual(['rules', 'reload']);
    expect(reload).toHaveBeenCalledWith(3, { bypassCache: true });
    expect(isExcluded(await getAdblock(), 'www.a.test')).toBe(true);

    await setRemoval({ tabId: 3, hostname: 'www.a.test', scope: 'site', on: true });
    await expect(getAdblock()).resolves.toEqual({ enabled: true, youtube: false, excluded: [] });
  });

  it('names the rulesets in the manifest, all off', () => {
    const resources = manifest.declarative_net_request.rule_resources;
    expect(resources.map((resource) => resource.id)).toEqual(RULESETS);
    expect(resources.every((resource) => !resource.enabled)).toBe(true);
  });
});
