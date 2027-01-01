import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createListener, sendToBackground } from '../src/shared/messaging';

const sender = { id: 'layzen' };
const sendMessage = vi.fn();

beforeEach(() => {
  vi.stubGlobal('chrome', { runtime: { id: 'layzen', sendMessage } });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('createListener', () => {
  const handle = vi.fn(({ tabId }: { tabId: number }) => ({
    hostname: `tab-${String(tabId)}`,
    editing: false, cinema: false,
  }));
  const message = { type: 'page/connect', payload: { tabId: 7 } };

  it('replies with the handler result', async () => {
    const reply = vi.fn();

    expect(createListener('page/connect', handle)(message, sender, reply)).toBe(true);
    await vi.waitFor(() => {
      expect(reply).toHaveBeenCalledWith({ ok: true, data: { hostname: 'tab-7', editing: false, cinema: false } });
    });
  });

  it('replies with the error when the handler fails', async () => {
    const reply = vi.fn();
    const listener = createListener('page/connect', () => Promise.reject(new Error('broken')));

    listener(message, sender, reply);
    await vi.waitFor(() => {
      expect(reply).toHaveBeenCalledWith({ ok: false, error: 'broken' });
    });
  });

  it.each([
    ['a non-object', 'page/connect', sender],
    ['another type', { type: 'content/ping', payload: null }, sender],
    ['a missing payload', { type: 'page/connect' }, sender],
    ['an invalid payload', { type: 'page/connect', payload: { tabId: '7' } }, sender],
    ['another extension', message, { id: 'someone-else' }],
  ])('ignores %s', (_name, input, from) => {
    const reply = vi.fn();

    expect(createListener('page/connect', handle)(input, from, reply)).toBe(false);
    expect(handle).not.toHaveBeenCalled();
    expect(reply).not.toHaveBeenCalled();
  });
});

describe('sendToBackground', () => {
  it('reports a failed send instead of throwing', async () => {
    sendMessage.mockRejectedValue(new Error('no receiver'));

    await expect(sendToBackground('content/ping', null)).resolves.toEqual({
      ok: false,
      error: 'no receiver',
    });
  });

  it('reports a missing reply', async () => {
    sendMessage.mockResolvedValue(undefined);

    await expect(sendToBackground('content/ping', null)).resolves.toEqual({
      ok: false,
      error: 'No reply received.',
    });
  });
});
