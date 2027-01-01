// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import escape from 'css.escape';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EditorApp } from '../src/editor/EditorApp';

const onClose = vi.fn();
const status = () => screen.getByRole('status').textContent;
const EMPTY = 'Click an element to select it';

let host: HTMLElement;
let target: HTMLElement;

beforeEach(() => {
  vi.stubGlobal('CSS', { escape });
  host = document.body.appendChild(document.createElement('div'));
  target = document.body.appendChild(document.createElement('article'));
  target.id = 'story';
  // The toolbar is rendered inside the host, as it is on a real page.
  render(<EditorApp host={host} onClose={onClose} />, {
    container: host,
  });
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  vi.resetAllMocks();
});

const select = () => {
  fireEvent.click(target);
};

describe('EditorApp', () => {
  it('names the selected element', () => {
    expect(status()).toBe(EMPTY);

    select();

    expect(status()).toBe('Selected: article#story');
    expect(screen.getByRole('status').title).toBe('#story');
  });

  it('clears the selection on the first Escape and closes on the second', () => {
    select();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(status()).toBe(EMPTY);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('forgets an element the page removes', async () => {
    select();

    target.remove();
    await act(
      () =>
        new Promise((done) => {
          requestAnimationFrame(done);
        }),
    );

    await vi.waitFor(() => {
      expect(status()).toBe(EMPTY);
    });
  });
});
