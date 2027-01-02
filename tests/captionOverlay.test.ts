// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createCaptions, tail } from '../src/caption/overlay';
import { DEFAULT_STYLE } from '../src/storage/captionStyle';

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
    vi.advanceTimersByTime(2500);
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

  it('shows the translation under the sentence, and either can be turned off', () => {
    const captions = createCaptions(() => Promise.resolve(null));

    captions.show('Hello.', true);
    captions.translate('Xin', false);
    captions.translate('Xin chào.', true);
    const host = document.querySelector('layzen-captions');
    const vietnamese = host?.shadowRoot?.querySelector('.vietnamese');
    expect(vietnamese?.querySelector('.old')?.textContent).toBe('Xin');
    expect(vietnamese?.querySelector('.new')?.textContent).toBe('chào.');
    expect(lines()).toEqual(['Hello.', 'Xin chào.']);
    captions.restyle({ ...DEFAULT_STYLE, english: false });
    expect(lines()).toEqual(['Xin chào.']);
    captions.restyle({ ...DEFAULT_STYLE, vietnamese: false });
    expect(lines()).toEqual(['Hello.']);
    captions.restyle(DEFAULT_STYLE);
    vi.advanceTimersByTime(2500);
    expect(lines()).toEqual([]);
    captions.dispose();
  });

  it('shows the end of a long sentence', () => {
    expect(tail('alpha beta gamma', 10)).toBe('…gamma');
    expect(tail('short', 10)).toBe('short');
  });
});
