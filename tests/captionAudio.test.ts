import { afterEach, describe, expect, it, vi } from 'vitest';

import { createAutoGain, toSentence } from '../src/caption/audio';
import { loadModel, MODELS } from '../src/caption/models';

afterEach(() => {
  vi.unstubAllGlobals();
});

const peak = (samples: Float32Array) => Math.max(...samples.map(Math.abs));

describe('createAutoGain', () => {
  it('raises quiet speech and leaves silence alone', () => {
    const louder = createAutoGain();
    expect(peak(louder(new Float32Array([0, 0.0002])))).toBeCloseTo(0.0002);
    expect(peak(louder(new Float32Array([0.005, -0.007])))).toBeCloseTo(0.7);
  });
});

describe('toSentence', () => {
  it('writes the capitals of a model as a sentence', () => {
    expect(toSentence(' XIN CHÀO CÁC BẠN ')).toBe('Xin chào các bạn');
    expect(toSentence('')).toBe('');
  });
});

describe('loadModel', () => {
  it('pins every file to a revision and a checksum', () => {
    for (const file of Object.values(MODELS).flat()) {
      expect(file.url).toMatch(/\/resolve\/[0-9a-f]{40}\//);
      expect(file.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('refuses a file that is not the expected one, and caches nothing', async () => {
    const put = vi.fn();
    const remove = vi.fn();
    vi.stubGlobal('caches', {
      open: () =>
        Promise.resolve({
          keys: () => Promise.resolve([{ url: 'https://a.test/old-model' }]),
          delete: remove,
          match: () => Promise.resolve(undefined),
          put,
        }),
    });
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('not a model')));

    await expect(loadModel('en', () => undefined)).rejects.toThrow('damaged');
    expect(put).not.toHaveBeenCalled();
    // A model no longer used is cleared out.
    expect(remove).toHaveBeenCalledWith({ url: 'https://a.test/old-model' });
  });
});
