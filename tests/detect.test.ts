// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';

import { detectPlayer, waitForPlayer } from '../src/video/detect';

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

  const sized = <T extends Element>(element: T): T => {
    element.getBoundingClientRect = () => new DOMRect(0, 0, 640, 360);
    return element;
  };
  const frame = (attributes: string) => {
    document.body.innerHTML = `<iframe id="frame" ${attributes}></iframe>`;
    return sized(document.getElementById('frame') as HTMLIFrameElement);
  };

  it.each([
    'src="https://www.youtube.com/embed/x"',
    'src="https://player.vimeo.com/video/1"',
    'src="https://other.test/player" allowfullscreen',
  ])('accepts a frame with %s', (attributes) => {
    frame(attributes);
    Object.defineProperty(HTMLIFrameElement.prototype, 'allowFullscreen', {
      configurable: true,
      get(this: HTMLIFrameElement) {
        return this.hasAttribute('allowfullscreen');
      },
    });

    expect(detected()).toBe('frame');
  });

  it.each([
    'src="https://ads.test/banner"',
    'src="https://notyoutube.com.evil.test/"',
    'src="https://www.youtube.com/live_chat?v=x" allowfullscreen',
    'src="https://www.twitch.tv/embed/name/chat"',
  ])(
    'ignores a frame with %s',
    (attributes) => {
      frame(attributes);

      expect(detected()).toBeNull();
    },
  );

  it('chooses the wrapper of a common player, which holds its controls', () => {
    document.body.innerHTML = '<div id="skin" class="html5-video-player"><video></video></div>';
    sized(document.getElementById('skin') as HTMLElement);

    expect(detected()).toBe('skin');
  });

  it('ignores a chat frame that only its wrapper gives away', () => {
    document.body.innerHTML = '<ytd-live-chat-frame><iframe allowfullscreen></iframe></ytd-live-chat-frame>';
    sized(document.querySelector('iframe') as HTMLIFrameElement);

    expect(detected()).toBeNull();
  });

  it('looks inside open shadow roots', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const inner = sized(document.createElement('video'));
    inner.id = 'shadowed';
    host.attachShadow({ mode: 'open' }).append(inner);

    expect(detected()).toBe('shadowed');
  });

  it('waits for a player that is added late, but not forever', async () => {
    await expect(waitForPlayer(50)).resolves.toBeNull();

    const waiting = waitForPlayer(2000);
    const late = sized(document.createElement('video'));
    document.body.append(late);

    await expect(waiting).resolves.toMatchObject({ element: late });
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
