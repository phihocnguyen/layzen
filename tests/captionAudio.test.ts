import { afterEach, describe, expect, it, vi } from 'vitest';

import { normalize, resample } from '../src/caption/audio';
import { clauses, remembering } from '../src/caption/clauses';
import { loadModel, SPEECH_MODELS } from '../src/caption/models';
import { detokenize, greedy } from '../src/caption/parakeet';
import { createSegmenter } from '../src/caption/segmenter';

afterEach(() => {
  vi.unstubAllGlobals();
});

const peak = (samples: Float32Array) => Math.max(...samples.map(Math.abs));

describe('sound for the recognizer', () => {
  it('is brought down to 16 kHz', () => {
    expect([...resample(new Float32Array([0, 3, 6, 9, 9, 9]), 48000)]).toEqual([3, 9]);
  });

  it('is brought up when quiet', () => {
    expect(peak(normalize(new Float32Array([0.005, -0.007])))).toBeCloseTo(0.7);
    expect(peak(normalize(new Float32Array(2)))).toBe(0);
  });
});

describe('segmenter', () => {
  /** A tenth of a second. */
  const piece = (level: number) => new Float32Array(1600).fill(level);

  it('ends a phrase at a pause and keeps a little sound before it', () => {
    const segmenter = createSegmenter();
    for (let i = 0; i < 20; i += 1) expect(segmenter.push(piece(0))).toBeNull();
    for (let i = 0; i < 10; i += 1) expect(segmenter.push(piece(0.2))).toBeNull();
    expect(segmenter.current()?.length).toBe(13 * 1600);
    const ended = Array.from({ length: 6 }, () => segmenter.push(piece(0))).filter(Boolean);
    expect(ended.map((phrase) => phrase?.length)).toEqual([19 * 1600]);
    expect(segmenter.current()).toBeNull();
  });

  it('cuts speech that never pauses at its quietest piece', () => {
    const segmenter = createSegmenter();
    let phrase: Float32Array | null = null;
    for (let i = 0; i < 80 && !phrase; i += 1) phrase = segmenter.push(piece(i === 60 ? 0.1 : 0.3));
    expect(phrase?.length).toBe(61 * 1600);
    expect(segmenter.current()?.length).toBe(19 * 1600);
  });

  it('ignores a click', () => {
    const segmenter = createSegmenter();
    segmenter.push(piece(0.5));
    for (let i = 0; i < 8; i += 1) expect(segmenter.push(piece(0))).toBeNull();
  });
});

describe('transducer search', () => {
  it('writes tokens and moves on as the model says', async () => {
    const said = [
      { token: 0, step: 0 },
      { token: 1, step: 2 },
      { token: 9, step: 0 },
    ];
    const seen: [number, number][] = [];
    const keep = vi.fn();
    const tokens = await greedy(
      3,
      9,
      (frame, last) => {
        seen.push([frame, last]);
        return Promise.resolve(said[seen.length - 1] ?? { token: 9, step: 1 });
      },
      keep,
    );
    expect(tokens).toEqual([0, 1]);
    expect(seen).toEqual([[0, 9], [0, 0], [2, 1]]);
    expect(keep).toHaveBeenCalledTimes(2);
    expect(detokenize(['▁Hel', 'lo', '▁there', '.'])).toBe('Hello there.');
  });
});

describe('translating by clause', () => {
  it('cuts at the end of sentences, and at commas in long ones', () => {
    expect(clauses('Hi there. How are you?')).toEqual(['Hi there.', 'How are you?']);
    expect(clauses('Yes, of course.')).toEqual(['Yes, of course.']);
    expect(clauses('one two three four five six, seven eight nine ten eleven')).toEqual([
      'one two three four five six,',
      'seven eight nine ten eleven',
    ]);
  });

  it('translates a clause once, and forgets the oldest', async () => {
    const translate = vi.fn((text: string) => Promise.resolve(text.toUpperCase()));
    const known = remembering(translate, 2);
    for (const clause of ['a', 'a', 'b', 'c', 'a']) await known(clause);
    expect(translate.mock.calls.map(([clause]) => clause)).toEqual(['a', 'b', 'c', 'a']);
  });
});

describe('loadModel', () => {
  it('pins every file to a revision and a checksum', () => {
    for (const file of Object.values(SPEECH_MODELS).flat()) {
      expect(file.url).toMatch(/\/resolve\/[0-9a-f]{40}\//);
      expect(file.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('refuses a file that is not the expected one, and caches nothing', async () => {
    const put = vi.fn();
    vi.stubGlobal('caches', {
      open: () => Promise.resolve({ match: () => Promise.resolve(undefined), put }),
    });
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('not a model')));

    await expect(loadModel(SPEECH_MODELS.wasm, () => undefined)).rejects.toThrow('damaged');
    expect(put).not.toHaveBeenCalled();
  });
});
