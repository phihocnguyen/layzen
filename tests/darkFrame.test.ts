// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';

import { createDarkMode } from '../src/dark/darkMode';

describe('dark mode in a frame', () => {
  it('still stops after the frame has moved to another site', () => {
    const page = document.implementation.createHTMLDocument();
    const view = {
      addEventListener: vi.fn(),
      removeEventListener: () => {
        throw new DOMException('Blocked a frame', 'SecurityError');
      },
    };
    Object.defineProperty(page, 'defaultView', { value: view });
    const remove = vi.spyOn(page, 'removeEventListener');

    const dark = createDarkMode(page, true);

    expect(() => {
      dark.stop();
    }).not.toThrow();
    // Whatever comes after the refused call is still cleaned up.
    expect(remove).toHaveBeenCalledWith('load', expect.any(Function), true);
  });
});
