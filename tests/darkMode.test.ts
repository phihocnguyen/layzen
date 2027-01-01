// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { darkBackground, darkBorder, lightText, parseRgb } from '../src/dark/colors';
import { createDarkMode } from '../src/dark/darkMode';

const color = (value: string) => {
  const parsed = parseRgb(value);
  if (!parsed) throw new Error(value);
  return parsed;
};

afterEach(() => {
  document.body.innerHTML = '';
  document.body.removeAttribute('style');
});

describe('colors', () => {
  it.each([
    ['rgb(255, 255, 255)', 'rgb(20, 20, 20)'],
    ['rgb(248, 248, 248)', 'rgb(26, 27, 25)'],
    ['rgba(255, 255, 255, 0.5)', 'rgba(20, 20, 20, 0.5)'],
    ['rgb(0, 0, 0)', null],
    ['rgb(30, 30, 30)', null],
    ['rgb(255, 204, 0)', null],
    ['rgba(0, 0, 0, 0)', null],
  ])('darkens the background %s', (from, to) => {
    expect(darkBackground(color(from))).toBe(to);
  });

  it('lightens dark text, keeping the hue of links', () => {
    expect(lightText(color('rgb(0, 0, 0)'))).toBe('rgb(228, 228, 226)');
    expect(lightText(color('rgb(240, 240, 240)'))).toBeNull();
    const link = color(lightText(color('rgb(0, 0, 238)')) ?? '');
    expect(link.b).toBeGreaterThan(link.r);
  });

  it('softens light borders only', () => {
    expect(darkBorder(color('rgb(220, 220, 220)'))).toBe('rgb(51, 52, 49)');
    expect(darkBorder(color('rgb(0, 0, 0)'))).toBeNull();
  });
});

describe('createDarkMode', () => {
  const add = (style: string, html = '') => {
    const element = document.createElement('div');
    element.setAttribute('style', style);
    element.innerHTML = html;
    document.body.append(element);
    return element;
  };
  const toned = (element: Element) => element.hasAttribute('data-layzen-tone');
  const background = (element: Element) => getComputedStyle(element).backgroundColor;

  it('recolors light boxes only, and restores the page', () => {
    const light = add('background-color: rgb(255, 255, 255)', '<video></video><img alt="">');
    const black = add('background-color: rgb(0, 0, 0)');
    const darkMode = createDarkMode();

    darkMode.set(true);
    expect(toned(light)).toBe(true);
    expect(background(black)).toBe('rgb(0, 0, 0)');
    expect(background(light)).toBe('rgb(20, 20, 20)');
    expect(light.querySelector('[data-layzen-tone]')).toBeNull();

    darkMode.set(false);
    expect(document.querySelector('[data-layzen-tone], style[data-layzen-dark]')).toBeNull();
    darkMode.stop();
  });

  it('colors what is added or changed later', async () => {
    const darkMode = createDarkMode();
    darkMode.set(true);

    const late = add('background-color: rgb(255, 255, 255)');
    await vi.waitFor(() => {
      expect(toned(late)).toBe(true);
    });
    expect(background(late)).toBeDefined();

    late.style.backgroundColor = 'rgb(0, 0, 0)';
    await vi.waitFor(() => {
      expect(background(late)).toBe('rgb(0, 0, 0)');
    });
    darkMode.stop();
  });
});
