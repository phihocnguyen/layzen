// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Captions } from '../src/caption/overlay';
import { follow } from '../src/youtube/follow';
import { cueAt, toCues } from '../src/youtube/cues';
import { getSubtitles } from '../src/youtube/transcript';
import { videoId } from '../src/youtube/videoId';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe('subtitle lines', () => {
  it('each stay until the next', () => {
    const cues = toCues(
      [
        { text: 'Hello\nthere', offset: 0, duration: 3000 },
        { text: 'Bye', offset: 2000, duration: 3000 },
        { text: ' ', offset: 9000, duration: 1 },
      ],
      1000,
    );
    expect(cues).toEqual([
      { start: 0, end: 2, text: 'Hello there' },
      { start: 2, end: 5, text: 'Bye' },
    ]);
    expect(cueAt(cues, 2.5)?.text).toBe('Bye');
    expect(cueAt(cues, 7)).toBeNull();
  });

  it('come from the video an address shows', () => {
    expect(videoId('https://www.youtube.com/watch?v=aircAruvnKk&t=3')).toBe('aircAruvnKk');
    expect(videoId('https://www.youtube.com/shorts/aircAruvnKk')).toBe('aircAruvnKk');
    expect(videoId('https://example.com/watch?v=aircAruvnKk')).toBe('');
  });
});

describe('fetching subtitles', () => {
  const serve = (tracks: string[], xml: string) => {
    vi.stubGlobal('fetch', (input: string | URL) => {
      const address = String(input);
      const captionTracks = tracks.map((languageCode) => ({
        languageCode,
        baseUrl: `https://www.youtube.com/api/timedtext?lang=${languageCode}`,
      }));
      return Promise.resolve(
        new Response(
          address.includes('youtubei')
            ? JSON.stringify({ captions: { playerCaptionsTracklistRenderer: { captionTracks } } })
            : xml,
        ),
      );
    });
  };

  it('takes a variant of English, and Vietnamese when there is one', async () => {
    serve(['en-GB', 'vi'], '<p t="1000" d="2000">Hi</p>');
    const cues = [{ start: 1, end: 3, text: 'Hi' }];
    await expect(getSubtitles('aircAruvnKk')).resolves.toEqual({
      videoId: 'aircAruvnKk',
      english: cues,
      vietnamese: cues,
    });
  });

  it('counts the older form in seconds, and finds no Vietnamese where there is none', async () => {
    serve(['en'], '<text start="1.5" dur="2">Hi</text>');
    await expect(getSubtitles('aircAruvnKk')).resolves.toMatchObject({
      english: [{ start: 1.5, end: 3.5 }],
      vietnamese: null,
    });
  });

  it('finds nothing on a video without English', async () => {
    serve(['fr'], '<p t="1" d="2">Salut</p>');
    await expect(getSubtitles('aircAruvnKk')).resolves.toBeNull();
  });
});

describe('following the video', () => {
  it('shows the line of the moment with its translation made ahead', async () => {
    vi.useFakeTimers();
    // jsdom's address cannot be moved to another site.
    const go = (id: string) => {
      vi.stubGlobal('location', { href: `https://www.youtube.com/watch?v=${id}` });
    };
    go('aaaaaaaaaaa');
    const video = document.body.appendChild(document.createElement('video'));
    const cue = vi.fn();
    const moved = vi.fn();
    const translate = vi.fn((text: string) => Promise.resolve(`vi ${text}`));
    follow(
      { videoId: 'aaaaaaaaaaa', english: [{ start: 0, end: 2, text: 'one' }, { start: 2, end: 4, text: 'two' }], vietnamese: null },
      { cue } as unknown as Captions,
      translate,
      moved,
    );

    await vi.advanceTimersByTimeAsync(600);
    expect(translate.mock.calls.map(([text]) => text)).toEqual(['one', 'two']);
    expect(cue).toHaveBeenLastCalledWith('one', 'vi one');
    video.currentTime = 3;
    await vi.advanceTimersByTimeAsync(200);
    expect(cue).toHaveBeenLastCalledWith('two', 'vi two');

    go('bbbbbbbbbbb');
    await vi.advanceTimersByTimeAsync(400);
    expect(moved).toHaveBeenCalledOnce();
  });
});
