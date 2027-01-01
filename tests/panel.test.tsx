// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createSession } from '../src/editor/session';
import { Panel } from '../src/editor/Panel';
import { toHexColor, toOffset } from '../src/editor/values';
import type { StyleRule } from '../src/shared/types';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

function renderPanel(declarations: Record<string, string> = {}) {
  const element = document.body.appendChild(document.createElement('div'));
  const handlers = { onSet: vi.fn(), onUnset: vi.fn(), onReset: vi.fn() };
  render(<Panel element={element} declarations={declarations} {...handlers} />);
  return handlers;
}

const click = (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }));
};
const type = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
};

describe('Panel', () => {
  it('hides a visible element and shows a hidden one', () => {
    const visible = renderPanel();
    click('Hide');
    expect(visible.onSet).toHaveBeenCalledWith({ display: 'none' });
    cleanup();

    const gone = renderPanel({ display: 'none' });
    click('Show');
    expect(gone.onUnset).toHaveBeenCalledWith('display');
  });

  it('applies a size', () => {
    const { onSet } = renderPanel();

    type('Width', '300');
    type('Height', '40');
    click('Apply size');

    expect(onSet).toHaveBeenCalledWith(expect.objectContaining({ width: '300px', height: '40px' }));
  });

  it('moves from the current offset', () => {
    const { onSet } = renderPanel({ translate: '20px -10px' });

    click('Move right');
    click('Move up');

    expect(onSet.mock.calls).toEqual([[{ translate: '30px -10px' }], [{ translate: '20px -20px' }]]);
  });

  it('sets colors and font size', () => {
    const { onSet } = renderPanel();

    type('Text color', '#ff0000');
    type('Background color', '#00ff00');
    type('Font size', '22');
    click('Apply font size');

    expect(onSet.mock.calls).toEqual([
      [{ color: '#ff0000' }],
      [{ 'background-color': '#00ff00' }],
      [{ 'font-size': '22px' }],
    ]);
  });
});

describe('values', () => {
  it.each([
    ['rgb(255, 0, 16)', '#ff0010'],
    ['rgba(0, 0, 0, 0)', '#ffffff'],
    ['oklch(0.5 0.1 200)', '#ffffff'],
  ])('converts %s', (color, hex) => {
    expect(toHexColor(color, '#ffffff')).toBe(hex);
  });

  it('reads offsets', () => {
    expect(toOffset('10px -5px')).toEqual({ x: 10, y: -5 });
    expect(toOffset('10px')).toEqual({ x: 10, y: 0 });
    expect(toOffset(undefined)).toEqual({ x: 0, y: 0 });
  });
});

describe('createSession', () => {
  it('keeps what the engine applied and tells subscribers', () => {
    const apply = vi.fn((rules: readonly StyleRule[]) => ({
      applied: [...rules],
      rejected: [],
    }));
    const clear = vi.fn();
    const session = createSession({ apply, clear });
    const listener = vi.fn();
    session.subscribe(listener);

    session.set('p', { color: 'red', display: 'none' });
    session.unset('p', 'display');
    expect(session.getState().rules).toEqual([{ selector: 'p', declarations: { color: 'red' } }]);

    session.discard();
    expect(session.getState().rules).toEqual([]);
    expect(clear).toHaveBeenCalledOnce();
    expect(listener).toHaveBeenCalledTimes(3);
  });
});
