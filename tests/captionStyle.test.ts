// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createCaptionSettings } from '../src/caption/settings';
import { DEFAULT_STYLE, getCaptionStyle, readCaptionStyle } from '../src/storage/captionStyle';
import { stubStorage } from './fakeStorage';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('readCaptionStyle', () => {
  it('reads the looks of earlier versions as a stroke', () => {
    expect(readCaptionStyle({ look: 'shadow' }).look).toBe('stroke');
    expect(readCaptionStyle({ look: 'box' }).look).toBe('background');
  });

  it('keeps only values that are safe to put into CSS', () => {
    expect(readCaptionStyle(null)).toEqual(DEFAULT_STYLE);
    expect(
      readCaptionStyle({ size: 99, color: [-5, 'red;}', 300], look: 'url(x)', position: 2 }),
    ).toEqual({ ...DEFAULT_STYLE, size: 4, color: [0, 255, 255], position: 15 });
    expect(readCaptionStyle({ english: false })).toMatchObject({ english: false, vietnamese: true });
  });
});

describe('subtitle settings', () => {
  function find(panel: HTMLElement, selector: string): HTMLElement {
    const element = panel.querySelector<HTMLElement>(selector);
    if (!element) throw new Error(`No ${selector}`);
    return element;
  }

  it('saves the chosen size, colour, style and position, and can reset', async () => {
    stubStorage();
    const panel = createCaptionSettings(() => undefined);
    const position = find(panel, 'input[aria-label="Vertical position"]') as HTMLInputElement;
    // The stored choices are shown once they have been read.
    await vi.waitFor(() => {
      expect(position.value).toBe('89');
    });

    position.value = '40';
    position.dispatchEvent(new Event('input'));
    [...panel.querySelectorAll('button')].find((b) => b.textContent === 'Stroke')?.click();
    // Each look shows its own slider.
    expect(find(panel, '[aria-label="Background opacity"]').parentElement?.hidden).toBe(true);
    expect(find(panel, '[aria-label="Stroke width"]').parentElement?.hidden).toBe(false);
    find(panel, '[aria-label="Largest"]').click();
    find(panel, '[aria-label="Yellow"]').click();
    await expect(getCaptionStyle()).resolves.toMatchObject({ color: [253, 224, 71], look: 'stroke', size: 4, position: 40 });

    [...panel.querySelectorAll('button')].find((b) => b.textContent === 'Reset')?.click();
    await expect(getCaptionStyle()).resolves.toEqual(DEFAULT_STYLE);
  });
});
