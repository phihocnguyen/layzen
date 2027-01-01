// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  within,
  type BoundFunctions,
  type queries,
} from '@testing-library/react';
import escape from 'css.escape';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createStyleEngine } from '../src/customization/styleEngine';
import { EditorApp } from '../src/editor/EditorApp';
import { createSession } from '../src/editor/session';

const onClose = vi.fn();
const status = () => screen.getByRole('status').textContent;
const EMPTY = 'Click an element to select it';

let host: HTMLElement;
let target: HTMLElement;
let screen: BoundFunctions<typeof queries>;

beforeEach(() => {
  vi.stubGlobal('CSS', { escape, supports: () => true });
  host = document.body.appendChild(document.createElement('div'));
  target = document.body.appendChild(document.createElement('article'));
  target.id = 'story';
  // Inside a shadow root, as on a real page, so its events appear to come from the host.
  const container = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('div'));
  const session = createSession(createStyleEngine());
  render(<EditorApp host={host} session={session} onClose={onClose} />, { container });
  screen = within(container);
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

  it('changes the selected element from the panel', () => {
    expect(screen.queryByRole('region', { name: 'Element settings' })).toBeNull();
    select();

    fireEvent.click(screen.getByRole('button', { name: 'Hide' }));

    expect(screen.getByRole('button', { name: 'Show' })).toBeDefined();
    expect(document.querySelector('style[data-layzen-styles]')).not.toBeNull();
  });

  it('undoes from the toolbar or the keyboard', () => {
    select();
    const undo = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Undo' });
    expect(undo().disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Hide' }));

    fireEvent.click(undo());
    expect(screen.getByRole('button', { name: 'Hide' })).toBeDefined();

    fireEvent.keyDown(window, { key: 'y', ctrlKey: true });
    expect(screen.getByRole('button', { name: 'Show' })).toBeDefined();
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(screen.getByRole('button', { name: 'Hide' })).toBeDefined();
  });

  it('says when a change is refused', () => {
    fireEvent.click(document.body);

    fireEvent.click(screen.getByRole('button', { name: 'Hide' }));

    expect(screen.getByRole('alert').textContent).toContain('can’t make that change');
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
