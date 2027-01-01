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

  it('tells the words just heard from those before', () => {
    const captions = createCaptions(() => Promise.resolve(null));
    const part = (name: string) =>
      document.querySelector('layzen-captions')?.shadowRoot?.querySelector(`.${name}`)?.textContent;

    captions.show('One two', false);
    expect([part('old'), part('new')]).toEqual([undefined, 'One two']);
    captions.show('One two three four', false);
    expect([part('old'), part('new')]).toEqual(['One two', 'three four']);
    // The end of the sentence repeats it.
    captions.show('One two three four', true);
    expect([part('old'), part('new')]).toEqual(['One two', 'three four']);
    captions.dispose();
  });

  it('shows the end of a long sentence', () => {
    expect(tail('alpha beta gamma', 10)).toBe('…gamma');
    expect(tail('short', 10)).toBe('short');
  });
});
