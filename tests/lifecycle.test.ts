import { afterEach, describe, expect, it, vi } from 'vitest';

import { handleInstalled } from '../src/background/lifecycle';
import { stubStorage } from './fakeStorage';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('handleInstalled', () => {
  it.each([
    ['install', 1],
    ['update', 0],
  ] as const)('on %s opens the welcome page %i time(s)', (reason, times) => {
    stubStorage();
    const create = vi.fn(() => Promise.resolve({}));
    vi.stubGlobal('chrome', {
      ...chrome,
      tabs: { create },
      runtime: { getURL: (path: string) => `chrome-extension://id/${path}` },
      scripting: { getRegisteredContentScripts: () => Promise.resolve([]) },
    });

    handleInstalled({ reason } as chrome.runtime.InstalledDetails);

    expect(create).toHaveBeenCalledTimes(times);
  });
});
