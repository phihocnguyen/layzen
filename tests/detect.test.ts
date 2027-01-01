// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';

import { detectPlayer } from '../src/video/detect';

afterEach(() => {
  document.body.innerHTML = '';
});

/** Adds a video with a size, since jsdom does no layout. */
function video(id: string, width: number, height: number, attributes = '', top = 0) {
  document.body.insertAdjacentHTML('beforeend', `<video id="${id}" ${attributes}></video>`);
  const element = document.getElementById(id) as HTMLVideoElement;
  element.getBoundingClientRect = () => new DOMRect(0, top, width, height);
  return element;
}
const detected = () => detectPlayer()?.element.id ?? null;

describe('detectPlayer', () => {
  it('finds nothing on a page without videos', () => {
    expect(detected()).toBeNull();
  });

  it('ignores videos that are tiny or not shown', () => {
    video('thumb', 120, 68);
    video('hidden', 640, 360, 'style="visibility: hidden"');
    video('clear', 640, 360, 'style="opacity: 0"');

    expect(detected()).toBeNull();
  });

  it('prefers the larger of two similar videos', () => {
    video('small', 320, 180);
    video('large', 800, 450);

    expect(detected()).toBe('large');
  });

  it('prefers a playing video with controls over a larger background loop', () => {
    const background = video('background', 1000, 600, 'autoplay loop');
    background.muted = true;
    const main = video('main', 480, 270, 'controls');
    Object.defineProperty(main, 'paused', { value: false });

    expect(detected()).toBe('main');
  });

  it('prefers a video on screen over one scrolled out of view', () => {
    video('below', 800, 450, '', 5000);
    video('here', 400, 225);

    expect(detected()).toBe('here');
  });
});
