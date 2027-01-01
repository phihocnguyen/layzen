// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';

import { isClickTrap } from '../src/protect/overlays';
import { getProtection, saveProtection } from '../src/storage/protection';
import { stubStorage } from './fakeStorage';

afterEach(() => {
  document.body.innerHTML = '';
});

function layer(html: string): Element {
  document.body.innerHTML = html;
  const element = document.getElementById('x') as HTMLElement;
  element.getBoundingClientRect = () => new DOMRect(0, 0, window.innerWidth, window.innerHeight);
  return element;
}

describe('isClickTrap', () => {
  it.each([
    '<div id="x" style="position: fixed"></div>',
    '<div id="x" style="position: fixed; opacity: 0"><img></div>',
    '<a id="x" href="https://ads.test/" style="position: absolute"></a>',
  ])('blocks %s', (html) => {
    expect(isClickTrap(layer(html), [])).toBe(true);
  });

  it.each([
    '<div id="x" style="position: fixed">Subscribe to read</div>',
    '<div id="x" style="position: fixed; background-color: rgba(0, 0, 0, 0.5)"></div>',
    '<div id="x" style="position: fixed"><button></button></div>',
    '<div id="x"></div>',
    '<div class="video-js"><div id="x" style="position: absolute"></div></div>',
  ])('leaves %s alone', (html) => {
    expect(isClickTrap(layer(html), [])).toBe(false);
  });

  it('ignores a small layer', () => {
    const element = layer('<div id="x" style="position: fixed"></div>');
    element.getBoundingClientRect = () => new DOMRect(0, 0, 40, 40);

    expect(isClickTrap(element, [])).toBe(false);
  });
});

describe('protection settings', () => {
  it('drop anything that is not a hostname', async () => {
    stubStorage({ 'protect:a.test': { enabled: true, allowed: ['ok.test', '<b>', 5] } });

    await saveProtection('a.test', {});

    await expect(getProtection('a.test')).resolves.toEqual({ enabled: true, allowed: ['ok.test'] });
  });
});
