// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('a captions script left behind by an extension reload', () => {
  it('takes itself out of the page without errors', async () => {
    vi.useFakeTimers();
    // jsdom has no top layer.
    Object.assign(HTMLElement.prototype, { showPopover: () => undefined, hidePopover: () => undefined });
    let connected = true;
    const get = () => {
      if (!connected) return Promise.reject(new Error('Extension context invalidated.'));
      return Promise.resolve({});
    };
    const event = { addListener: vi.fn(), removeListener: vi.fn() };
    const runtime = { id: 'layzen' as string | undefined, onMessage: event, sendMessage: get };
    vi.stubGlobal('chrome', { runtime, storage: { local: { get }, onChanged: event } });
    const video = document.body.appendChild(document.createElement('video'));
    vi.spyOn(video, 'getBoundingClientRect').mockReturnValue({ width: 640, height: 360 } as DOMRect);

    await import('../src/content/captions');
    await vi.advanceTimersByTimeAsync(1000);
    expect(document.querySelector('layzen-caption-settings')).not.toBeNull();

    connected = false;
    runtime.id = undefined;
    await vi.advanceTimersByTimeAsync(3000);
    expect(document.querySelector('layzen-caption-settings')).toBeNull();
  });
});
