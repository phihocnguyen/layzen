import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { connectPage, UNSUPPORTED_PAGE } from '../src/background/connectPage';

const executeScript = vi.fn();
const sendMessage = vi.fn();
const extensionPage = { url: 'chrome-extension://layzen/popup.html' };

beforeEach(() => {
  vi.stubGlobal('chrome', {
    runtime: { getURL: () => 'chrome-extension://layzen/' },
    scripting: { executeScript },
    tabs: { sendMessage },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('connectPage', () => {
  it('injects the content script and returns its hostname', async () => {
    sendMessage.mockResolvedValue({ ok: true, data: { hostname: 'example.com' } });

    await expect(connectPage({ tabId: 3 }, extensionPage)).resolves.toEqual({
      hostname: 'example.com',
    });
    expect(executeScript).toHaveBeenCalledWith({ target: { tabId: 3 }, files: ['content.js'] });
  });

  it('explains when Chrome refuses the injection', async () => {
    executeScript.mockRejectedValue(new Error('Cannot access a chrome:// URL'));

    await expect(connectPage({ tabId: 3 }, extensionPage)).rejects.toThrow(UNSUPPORTED_PAGE);
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('refuses requests from web page content scripts', async () => {
    await expect(connectPage({ tabId: 3 }, { url: 'https://example.com/' })).rejects.toThrow(
      'Only extension pages',
    );
    expect(executeScript).not.toHaveBeenCalled();
  });
});
