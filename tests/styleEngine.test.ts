// @vitest-environment jsdom
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { hidden, mergeRule, moved, resized } from '../src/customization/operations';
import { createStyleEngine } from '../src/customization/styleEngine';

beforeAll(() => {
  // jsdom has no CSS.supports; real value checking is covered by the browser test.
  vi.stubGlobal('CSS', { supports: (_property: string, value: string) => value !== 'nonsense' });
});
afterAll(() => {
  vi.unstubAllGlobals();
});
afterEach(() => {
  document.documentElement.querySelectorAll('style').forEach((style) => {
    style.remove();
  });
});

const sheets = () => document.querySelectorAll<HTMLStyleElement>('style[data-layzen-styles]');
const css = () =>
  [...(sheets()[0]?.sheet?.cssRules ?? [])].map((rule) => rule.cssText).join('\n');

describe('createStyleEngine', () => {
  it('writes important rules into one stylesheet without touching elements', () => {
    document.body.innerHTML = '<p id="a" style="color: green">Hi</p>';
    const markup = document.body.innerHTML;

    const result = createStyleEngine().apply([
      { selector: '#a', declarations: { color: 'red' } },
    ]);

    expect(result.rejected).toEqual([]);
    expect(css()).toContain(':is(#a):not(#layzen-none)');
    expect(css()).toContain('color: red !important');
    expect(document.body.innerHTML).toBe(markup);
  });

  it('replaces earlier rules and removes everything on clear', () => {
    const engine = createStyleEngine();
    engine.apply([{ selector: 'p', declarations: { color: 'red' } }]);
    engine.apply([{ selector: 'p', declarations: { opacity: '0.5' } }]);

    expect(sheets()).toHaveLength(1);
    expect(css()).not.toContain('color');

    engine.clear();
    expect(sheets()).toHaveLength(0);
  });

  it.each(['p {', 'p} body{display:none', '??', 'a'.repeat(1001)])(
    'rejects the selector %s',
    (selector) => {
      const result = createStyleEngine().apply([{ selector, declarations: { color: 'red' } }]);

      expect(result).toEqual({ applied: [], rejected: [selector] });
      expect(css()).toBe('');
    },
  );

  it.each([
    ['position', 'fixed'],
    ['background-image', 'none'],
    ['color', 'red; display: none'],
    ['color', 'red } body { color: blue'],
    ['background-color', 'url(https://evil.test/x)'],
    ['font-family', 'a\\75rl'],
    ['color', 'nonsense'],
  ])('refuses %s: %s', (property, value) => {
    const result = createStyleEngine().apply([
      { selector: 'p', declarations: { [property]: value, opacity: '1' } },
    ]);

    expect(result.rejected).toEqual([`p { ${property} }`]);
    expect(result.applied).toEqual([{ selector: 'p', declarations: { opacity: '1' } }]);
  });

  it('restores its stylesheet if the page removes it, until cleared', async () => {
    const engine = createStyleEngine();
    engine.apply([{ selector: 'p', declarations: { color: 'red' } }]);

    sheets()[0]?.remove();
    await vi.waitFor(() => {
      expect(css()).toContain('color: red');
    });

    engine.clear();
    await Promise.resolve();
    expect(sheets()).toHaveLength(0);
  });

  it('never lets a hiding rule match the page itself', () => {
    createStyleEngine().apply([{ selector: '.later', declarations: hidden() }]);

    expect(css()).toContain(':not(html, body)');
  });

  it('refuses to hide the whole page', () => {
    const result = createStyleEngine().apply([
      { selector: 'body', declarations: { ...hidden(), color: 'red' } },
    ]);

    expect(result.rejected).toEqual(['body { display }']);
    expect(css()).not.toContain('display');
  });
});

describe('operations', () => {
  it('rounds sizes and offsets to whole pixels', () => {
    expect(resized(10.4, 20.6)).toMatchObject({ width: '10px', height: '21px' });
    expect(moved(-3.4, 8)).toEqual({ translate: '-3px 8px' });
  });

  it('merges declarations into the rule for a selector without changing the input', () => {
    const first = mergeRule([], 'p', { color: 'red' });
    const second = mergeRule(first, 'p', { opacity: '0.5' });

    expect(second).toEqual([{ selector: 'p', declarations: { color: 'red', opacity: '0.5' } }]);
    expect(first).toEqual([{ selector: 'p', declarations: { color: 'red' } }]);
    expect(mergeRule(second, 'a', hidden())).toHaveLength(2);
  });
});
