// @vitest-environment jsdom
import escape from 'css.escape';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { generateSelector, isStableName } from '../src/customization/selector';

beforeAll(() => {
  vi.stubGlobal('CSS', { escape });
});
afterAll(() => {
  vi.unstubAllGlobals();
});

/** Renders the markup and returns the selector for the element marked `data-target`. */
function selectorFor(html: string): string | null {
  document.body.innerHTML = html;
  const target = document.querySelector('[data-target]') as Element;
  const selector = generateSelector(target);
  if (selector) {
    expect([...document.querySelectorAll(selector)]).toEqual([target]);
  }
  return selector;
}

describe('generateSelector', () => {
  it.each([
    ['a stable id', '<p id="intro" class="lead" data-target></p>', '#intro'],
    ['a test attribute', '<p data-testid="price" data-target></p>', 'p[data-testid="price"]'],
    ['stable classes', '<p class="lead active css-1ab2c3" data-target></p><p></p>', 'p.lead'],
    ['a landmark tag', '<main data-target></main>', 'main'],
    ['position', '<ul><li></li><li data-target></li></ul>', 'li:nth-of-type(2)'],
    [
      'a named ancestor when the element is not unique',
      '<div id="a"><span class="tag"></span></div><div id="b"><span class="tag" data-target></span></div>',
      '#b > span.tag',
    ],
    [
      'position when an id is duplicated',
      '<i id="x"></i><i id="x" data-target></i>',
      'i:nth-of-type(2)',
    ],
    ['position when an id is generated', '<b id=":r5:" data-target></b>', 'b'],
  ])('uses %s', (_name, html, expected) => {
    expect(selectorFor(html)).toBe(expected);
  });

  it('escapes names that are not plain CSS identifiers', () => {
    expect(selectorFor('<p id="1.a:b" data-target></p>')).not.toBeNull();
    expect(selectorFor('<p aria-label=\'Say "hi" \\ [now]\' data-target></p>')).not.toBeNull();
  });

  it('can identify any element in a repetitive page', () => {
    document.body.innerHTML = '<div><div><a></a><a></a></div><div><a></a></div></div>'.repeat(3);

    for (const element of document.querySelectorAll('*')) {
      const selector = generateSelector(element) as string;
      expect([...document.querySelectorAll(selector)]).toEqual([element]);
    }
  });

  it('returns null for an element outside the document', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const inner = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('p'));

    expect(generateSelector(inner)).toBeNull();
    expect(generateSelector(document.createElement('p'))).toBeNull();
  });
});

describe('isStableName', () => {
  it.each(['header', 'nav-link', 'col-md-6', 'item2', 'mt-4', 'btn__icon'])('keeps %s', (name) => {
    expect(isStableName(name)).toBe(true);
  });

  it.each(['', 'css-1q2w3e', 'sc-bdVaJa', 'Button_root__3fGh2', 'ember12345', ':r0:', 'x7Gh2k'])(
    'rejects "%s"',
    (name) => {
      expect(isStableName(name)).toBe(false);
    },
  );
});
