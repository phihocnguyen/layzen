// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createCaptionSettings } from '../src/cinema/captionSettings';
import { DEFAULT_STYLE, getCaptionStyle, readCaptionStyle } from '../src/storage/captionStyle';
import { stubStorage } from './fakeStorage';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('readCaptionStyle', () => {
  it('keeps only values that are safe to put into CSS', () => {
    expect(readCaptionStyle(null)).toEqual(DEFAULT_STYLE);
    expect(
      readCaptionStyle({ size: 99, color: [-5, 'red;}', 300], look: 'url(x)', position: 2 }),
    ).toEqual({ size: 4, color: [0, 255, 255], look: 'box', position: 15 });
  });
});

describe('subtitle settings', () => {
  function find(panel: HTMLElement, selector: string): HTMLElement {
    const element = panel.querySelector<HTMLElement>(selector);
    if (!element) throw new Error(`No ${selector}`);
    return element;
  }

  it('saves the chosen colour, size and position, and can reset', async () => {
    stubStorage();
    const panel = createCaptionSettings(() => undefined);
    const position = find(panel, 'input[aria-label="Vertical position"]') as HTMLInputElement;
    // The stored choices are shown once they have been read.
    await vi.waitFor(() => {
      expect(position.value).toBe('89');
    });

    position.value = '40';
    position.dispatchEvent(new Event('input'));
    find(panel, '[aria-label="Yellow"]').click();
    find(panel, '[aria-label="Largest"]').click();
    await expect(getCaptionStyle()).resolves.toMatchObject({ color: [253, 224, 71], size: 4, position: 40 });

    [...panel.querySelectorAll('button')].find((b) => b.textContent === 'Reset')?.click();
    await expect(getCaptionStyle()).resolves.toEqual(DEFAULT_STYLE);
  });
});
