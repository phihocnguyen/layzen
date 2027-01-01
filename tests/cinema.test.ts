// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { findChat } from '../src/cinema/chat';
import { createCinema, playerContainer } from '../src/cinema/cinema';
import { createSeek, formatTime } from '../src/cinema/seek';
import {
  getCinemaSettings,
  listAutoStartSites,
  saveCinemaSettings,
} from '../src/storage/cinemaSettings';
import { stubStorage } from './fakeStorage';

// jsdom has no popovers; these record what the browser would be asked to do.
const show = vi.fn();
const hide = vi.fn();

beforeEach(() => {
  Object.assign(HTMLElement.prototype, { showPopover: show, hidePopover: hide });
});
afterEach(() => {
  document.body.innerHTML = '';
  document.documentElement.querySelectorAll('style').forEach((style) => {
    style.remove();
  });
  vi.resetAllMocks();
});

const press = () => {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
};
const player = (html = '<video id="v"></video>') => {
  document.body.innerHTML = html;
  return document.getElementById('v') as HTMLElement;
};

describe('createCinema', () => {
  it('has a controls bar only while active', () => {
    const cinema = createCinema();
    cinema.enter(player());
    expect(document.querySelector('layzen-cinema-controls')).not.toBeNull();
    expect(show).toHaveBeenCalledTimes(2);

    cinema.exit();
    expect(document.querySelector('layzen-cinema-controls')).toBeNull();
  });

  it('lifts the player and puts everything back on exit', () => {
    const element = player('<div><video id="v" popover="auto" class="x"></video></div>');
    const markup = document.documentElement.innerHTML;
    const onExit = vi.fn();
    const cinema = createCinema(onExit);

    expect(cinema.enter(element)).toBe(true);
    expect(element.getAttribute('popover')).toBe('manual');

    cinema.exit();
    cinema.exit();
    expect(document.documentElement.innerHTML).toBe(markup);
    expect(onExit).toHaveBeenCalledOnce();
  });

  it('exits on Escape, and when the page removes the player', async () => {
    const cinema = createCinema();
    cinema.enter(player());
    press();
    expect(cinema.isActive()).toBe(false);

    const element = player();
    cinema.enter(element);
    element.remove();
    await vi.waitFor(() => {
      expect(cinema.isActive()).toBe(false);
    });
  });

  it('leaves no trace if the browser refuses', () => {
    show.mockImplementation(() => {
      throw new Error('no');
    });
    const element = player();

    expect(createCinema().enter(element)).toBe(false);
    expect(element.attributes).toHaveLength(1);
    expect(document.querySelector('style')).toBeNull();
  });
});

describe('findChat', () => {
  const chat = (width: number, height: number) => {
    document.body.innerHTML = '<video id="v"></video><ytd-live-chat-frame></ytd-live-chat-frame>';
    const element = document.querySelector('ytd-live-chat-frame') as HTMLElement;
    element.getBoundingClientRect = () => new DOMRect(0, 0, width, height);
    return element;
  };
  const video = () => document.getElementById('v') as HTMLElement;

  it('finds a live chat that is open', () => {
    const element = chat(360, 500);

    expect(findChat(video())).toBe(element);
  });

  it('ignores a collapsed one', () => {
    chat(360, 40);

    expect(findChat(video())).toBeNull();
  });
});

describe('createSeek', () => {
  it('moves through what can be played', () => {
    const video = document.createElement('video');
    Object.defineProperty(video, 'seekable', {
      value: { length: 1, start: () => 0, end: () => 100 },
    });
    Object.defineProperty(video, 'duration', { value: 100 });
    let time = 5;
    Object.defineProperty(video, 'currentTime', {
      get: () => time,
      set: (next: number) => (time = next),
    });
    const seek = createSeek(video, new AbortController().signal);
    const press = (label: string) => {
      seek.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)?.click();
    };

    press('Back 10 seconds');
    expect(time).toBe(0);
    press('Forward 10 seconds');
    expect(time).toBe(10);
    expect(seek.querySelector('output')?.textContent).toBe('0:10 / 1:40');
    expect(formatTime(3725)).toBe('1:02:05');
  });
});

describe('playerContainer', () => {
  it('includes the wrappers that are the size of the video', () => {
    document.body.innerHTML =
      '<main id="page"><div id="skin"><div id="wrap"><video id="v"></video></div></div></main>';
    const size = (id: string, width: number, height: number) => {
      const element = document.getElementById(id) as HTMLElement;
      element.getBoundingClientRect = () => new DOMRect(0, 0, width, height);
      return element;
    };
    const video = size('v', 640, 360);
    size('wrap', 640, 360);
    const skin = size('skin', 660, 400);
    size('page', 1200, 2000);

    expect(playerContainer(video)).toBe(skin);
  });
});

describe('cinema settings', () => {
  it('are kept per site and reject bad values', async () => {
    stubStorage({ 'cinema:bad.test': { autoStart: 'yes' } });

    await saveCinemaSettings('a.test', { autoStart: true });

    await expect(getCinemaSettings('a.test')).resolves.toEqual({ autoStart: true });
    await expect(getCinemaSettings('bad.test')).resolves.toEqual({ autoStart: false });
    await expect(listAutoStartSites()).resolves.toEqual(['a.test']);
  });
});
