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
  const state = { hostname: 'example.com', editing: false, cinema: false };

  it('injects the content script when none answers', async () => {
    sendMessage.mockRejectedValueOnce(new Error('no receiver'));
    sendMessage.mockResolvedValue({ ok: true, data: state });

    await expect(connectPage({ tabId: 3 }, extensionPage)).resolves.toEqual(state);
    expect(executeScript).toHaveBeenCalledWith({ target: { tabId: 3 }, files: ['content.js'] });
  });

  it('leaves a running content script in place', async () => {
    sendMessage.mockResolvedValue({ ok: true, data: { ...state, editing: true } });

    await expect(connectPage({ tabId: 3 }, extensionPage)).resolves.toEqual({
      ...state,
      editing: true,
    });
    expect(executeScript).not.toHaveBeenCalled();
  });

  it('explains when Chrome refuses the injection', async () => {
    sendMessage.mockRejectedValue(new Error('no receiver'));
    executeScript.mockRejectedValue(new Error('Cannot access a chrome:// URL'));

    await expect(connectPage({ tabId: 3 }, extensionPage)).rejects.toThrow(UNSUPPORTED_PAGE);
  });

  it('refuses requests from web page content scripts', async () => {
    await expect(connectPage({ tabId: 3 }, { url: 'https://example.com/' })).rejects.toThrow(
      'Only extension pages',
    );
    expect(executeScript).not.toHaveBeenCalled();
  });
});
