// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { findFloatingAds, hideFloatingAds } from '../src/protect/floating';

const picture = '<img alt="" src="a.gif">';
const advert = (href: string, rel = '') => `<a href="${href}" rel="${rel}">${picture}</a>`;
const found = (html: string) => {
  document.body.innerHTML = html;
  return findFloatingAds().map((box) => box.id);
};

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    width: 300,
    height: 60,
  } as DOMRect);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('findFloatingAds', () => {
  it('finds a floating box of linked pictures, whatever it is called', () => {
    expect(
      found(`<div id="a" style="position:fixed">${advert('https://bet.example/')}
               <a href="#">close</a></div>
             <div id="b" style="position:sticky"><div>${advert('/go', 'nofollow')}</div></div>`),
    ).toEqual(['a', 'b']);
  });

  it.each([
    ['a box that scrolls with the page', `<div>${advert('https://bet.example/')}</div>`],
    ['links within the site', `<div style="position:fixed">${advert('/news')}</div>`],
    ['a text link', '<div style="position:fixed"><a href="https://a.example/">docs</a></div>'],
    [
      'a header with one sponsor',
      `<div style="position:sticky">${advert('https://s.example/')}<a href="/a">a</a>
         <a href="/b">b</a></div>`,
    ],
    [
      'a player',
      `<div style="position:fixed"><video></video>${advert('https://a.example/')}</div>`,
    ],
  ])('leaves %s', (_name, html) => {
    expect(found(html)).toEqual([]);
  });
});

describe('hideFloatingAds', () => {
  it('hides a late banner and brings it back when stopped', async () => {
    vi.useFakeTimers();
    document.body.innerHTML = '';
    const stop = hideFloatingAds();
    document.body.innerHTML = `<div id="a" style="position:fixed">${advert('https://b.example/')}</div>`;
    await vi.advanceTimersByTimeAsync(600);
    const box = document.getElementById('a');
    expect(box?.style.display).toBe('none');

    stop();
    expect(box?.style.display).toBe('');
  });
});

describe('a grid of picture results', () => {
  const tiles = (count: number) =>
    Array.from({ length: count }, (_, i) => advert(`https://site${String(i)}.example/`)).join('');

  it('is not an advert, even in a fixed box', () => {
    expect(found(`<div style="position:fixed">${tiles(20)}</div>`)).toEqual([]);
  });

  it('comes back if it was hidden while still filling up', async () => {
    vi.useFakeTimers();
    document.body.innerHTML = `<div id="a" style="position:sticky">${tiles(2)}</div>`;
    const stop = hideFloatingAds();
    await vi.advanceTimersByTimeAsync(600);
    const box = document.getElementById('a');
    expect(box?.style.display).toBe('none');

    box?.insertAdjacentHTML('beforeend', tiles(10));
    await vi.advanceTimersByTimeAsync(600);
    expect(box?.style.display).toBe('');
    stop();
  });
});
