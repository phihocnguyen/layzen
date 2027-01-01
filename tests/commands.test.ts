import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { handleCommand } from '../src/background/commands';

const sendMessage = vi.fn();
const executeScript = vi.fn();
const tab = { id: 5 } as chrome.tabs.Tab;

beforeEach(() => {
  sendMessage.mockResolvedValue({ ok: true, data: {} });
  vi.stubGlobal('chrome', { tabs: { sendMessage }, scripting: { executeScript } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('handleCommand', () => {
  it('toggles Cinema Mode in the current tab', async () => {
    await handleCommand('toggle-cinema', tab);

    expect(sendMessage).toHaveBeenLastCalledWith(5, { type: 'cinema/toggle', payload: null });
  });

  it('ignores other commands and a missing tab', async () => {
    await handleCommand('other', tab);
    await handleCommand('toggle-cinema');

    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('stays quiet on pages Chrome protects', async () => {
    sendMessage.mockRejectedValue(new Error('no receiver'));
    executeScript.mockRejectedValue(new Error('denied'));

    await expect(handleCommand('toggle-cinema', tab)).resolves.toBeUndefined();
  });
});
