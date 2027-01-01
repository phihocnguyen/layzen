// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';

import { bannerAt } from '../src/protect/zapper';

afterEach(() => {
  document.body.innerHTML = '';
});

const byId = (id: string) => document.getElementById(id) as HTMLElement;

/** jsdom has no layout, so the stack under the pointer and the sizes are given. */
function pointAt(...ids: string[]): Element | null {
  document.elementsFromPoint = () => [...ids.map(byId), document.body];
  return bannerAt(1, 1);
}

const size = (id: string, width: number, height: number) => {
  byId(id).getBoundingClientRect = () => new DOMRect(0, 0, width, height);
};

describe('bannerAt', () => {
  it('takes the top element with its close-fitting wrappers', () => {
    document.body.innerHTML =
      '<div id="page"><video></video><div id="ad"><div id="frame"><img id="img"></div></div></div>';
    size('img', 300, 100);
    size('frame', 300, 100);
    size('ad', 320, 120);
    size('page', 320, 120);

    expect(pointAt('img', 'frame', 'ad', 'page')?.id).toBe('ad');
  });

  it.each([
    '<video id="x"></video>',
    '<iframe id="x" allowfullscreen></iframe>',
    '<div class="video-js" id="x"></div>',
    '<div id="x"><video></video></div>',
  ])('never takes %s', (html) => {
    document.body.innerHTML = html;

    expect(pointAt('x')).toBeNull();
  });
});
