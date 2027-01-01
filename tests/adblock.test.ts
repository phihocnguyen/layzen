import { afterEach, describe, expect, it, vi } from 'vitest';

import { RULESETS, syncAdblock } from '../src/background/adblock';
import manifest from '../public/manifest.json';
import { saveAdblock } from '../src/storage/adblock';
import { stubStorage } from './fakeStorage';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('syncAdblock', () => {
  it('follows the switch, which starts off', async () => {
    stubStorage();
    const updateEnabledRulesets = vi.fn(() => Promise.resolve());
    vi.stubGlobal('chrome', { ...chrome, declarativeNetRequest: { updateEnabledRulesets } });

    await syncAdblock();
    expect(updateEnabledRulesets).toHaveBeenLastCalledWith({ disableRulesetIds: RULESETS });

    await saveAdblock({ enabled: true });
    await syncAdblock();
    expect(updateEnabledRulesets).toHaveBeenLastCalledWith({ enableRulesetIds: RULESETS });
  });

  it('names the rulesets in the manifest, all off', () => {
    const resources = manifest.declarative_net_request.rule_resources;
    expect(resources.map((resource) => resource.id)).toEqual(RULESETS);
    expect(resources.every((resource) => !resource.enabled)).toBe(true);
  });
});
