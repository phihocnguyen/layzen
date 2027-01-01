import { afterEach, describe, expect, it, vi } from 'vitest';

import { captionEvent, captionTabClosed, setCaption } from '../src/background/caption';
import { getCaption } from '../src/storage/caption';
import { stubStorage } from './fakeStorage';

afterEach(() => {
  vi.unstubAllGlobals();
});

function setup(capture: () => Promise<string> = () => Promise.resolve('stream-1')) {
  stubStorage();
  let open = false;
  const sent: unknown[] = [];
  const offscreen = {
    createDocument: vi.fn(() => {
      open = true;
      return Promise.resolve();
    }),
    closeDocument: vi.fn(() => {
      open = false;
      return Promise.resolve();
    }),
  };
  vi.stubGlobal('chrome', {
    ...chrome,
    offscreen,
    tabCapture: { getMediaStreamId: capture },
    scripting: { executeScript: () => Promise.resolve([]) },
    tabs: { sendMessage: () => Promise.resolve({ ok: true, data: null }) },
    runtime: {
      getURL: (path: string) => `chrome-extension://id/${path}`,
      getContexts: () => Promise.resolve(open ? [{}] : []),
      sendMessage: (message: unknown) => {
        sent.push(message);
        return Promise.resolve({ ok: true, data: null });
      },
    },
  });
  return { sent, offscreen };
}

const own = { url: 'chrome-extension://id/offscreen.html' };

describe('captions in the background', () => {
  it('hands the captured tab to the offscreen document', async () => {
    const { sent } = setup();

    await setCaption({ tabId: 4, on: true, language: 'vi' });

    expect(sent).toEqual([
      { type: 'offscreen/start', payload: { streamId: 'stream-1', language: 'vi' } },
    ]);
    await expect(getCaption()).resolves.toMatchObject({ tabId: 4, status: 'starting' });
  });

  it('releases the audio when switched off or when the tab closes', async () => {
    const { offscreen } = setup();
    await setCaption({ tabId: 4, on: true, language: 'en' });
    await captionTabClosed(9);
    expect(offscreen.closeDocument).not.toHaveBeenCalled();

    await captionTabClosed(4);
    expect(offscreen.closeDocument).toHaveBeenCalledOnce();
    await expect(getCaption()).resolves.toMatchObject({ tabId: null, status: 'off' });
  });

  it('says why it could not start', async () => {
    setup(() => Promise.reject(new Error('Not allowed here.')));

    await setCaption({ tabId: 4, on: true, language: 'en' });

    await expect(getCaption()).resolves.toMatchObject({
      tabId: null,
      status: 'error',
      message: 'Not allowed here.',
    });
  });

  it('believes only the offscreen document', async () => {
    setup();
    await setCaption({ tabId: 4, on: true, language: 'en' });

    await captionEvent({ kind: 'status', status: 'listening' }, { url: 'https://a.test/' });
    await expect(getCaption()).resolves.toMatchObject({ status: 'starting' });
    await captionEvent({ kind: 'status', status: 'listening' }, own);
    await expect(getCaption()).resolves.toMatchObject({ status: 'listening' });
  });
});
