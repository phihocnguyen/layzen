// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createCaptions, tail } from '../src/caption/overlay';

beforeEach(() => {
  vi.useFakeTimers();
  // jsdom has no top layer.
  HTMLElement.prototype.showPopover = vi.fn();
  HTMLElement.prototype.hidePopover = vi.fn();
});
afterEach(() => {
  vi.useRealTimers();
  document.documentElement.querySelector('layzen-captions')?.remove();
});

const lines = () =>
  [...(document.querySelector('layzen-captions')?.shadowRoot?.querySelectorAll('p') ?? [])].map(
    (line) => line.textContent,
  );

describe('captions', () => {
  it('shows one sentence and takes it away at a pause', () => {
    const captions = createCaptions(() => Promise.resolve(null));

    captions.show('One', false);
    captions.show('One two', true);
    expect(lines()).toEqual(['One two']);
    vi.advanceTimersByTime(600);
    expect(lines()).toEqual([]);

    captions.show('Three', false);
    expect(lines()).toEqual(['Three']);
    vi.advanceTimersByTime(3000);
    expect(lines()).toEqual([]);
    captions.dispose();
    expect(document.querySelector('layzen-captions')).toBeNull();
  });

  it('shows the end of a long sentence', () => {
    expect(tail('alpha beta gamma', 10)).toBe('…gamma');
    expect(tail('short', 10)).toBe('short');
  });
});
