// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createEditor, HOST_TAG, type Editor } from '../src/editor/createEditor';
import { Toolbar } from '../src/editor/Toolbar';

const hosts = () => document.querySelectorAll(HOST_TAG);
const press = (key: string) => {
  const event = new KeyboardEvent('keydown', { key, cancelable: true });
  window.dispatchEvent(event);
  return event;
};

let editor: Editor;

afterEach(async () => {
  await act(async () => {
    editor.close();
    await Promise.resolve();
  });
  cleanup();
});

async function open() {
  editor = createEditor();
  await act(async () => {
    editor.open();
    await Promise.resolve();
  });
}

describe('createEditor', () => {
  it('adds one isolated host, however often it is opened', async () => {
    await open();
    editor.open();

    expect(editor.isOpen()).toBe(true);
    expect(hosts()).toHaveLength(1);
    // A closed shadow root is not reachable from the page.
    expect(hosts()[0]?.shadowRoot).toBeNull();
  });

  it('replaces an overlay left by an earlier copy', async () => {
    document.documentElement.append(document.createElement(HOST_TAG));

    await open();

    expect(hosts()).toHaveLength(1);
  });

  it('closes on Escape and stops listening', async () => {
    await open();

    expect(press('a').defaultPrevented).toBe(false);
    await act(async () => {
      expect(press('Escape').defaultPrevented).toBe(true);
      await Promise.resolve();
    });
    expect(editor.isOpen()).toBe(false);
    expect(hosts()).toHaveLength(0);
    expect(press('Escape').defaultPrevented).toBe(false);
  });
});

describe('Toolbar', () => {
  it('has a close button', () => {
    editor = createEditor();
    const onClose = vi.fn();
    const history = {
      canUndo: false,
      canRedo: false,
      canReset: false,
      onUndo: vi.fn(),
      onRedo: vi.fn(),
      onReset: vi.fn(),
    };
    render(
      <Toolbar
        {...history}
        selection={null}
        selector={null}
        onClearSelection={vi.fn()}
        onClose={onClose}
      />,
    );

    screen.getByRole('button', { name: 'Close editor' }).click();

    expect(onClose).toHaveBeenCalledOnce();
  });
});
