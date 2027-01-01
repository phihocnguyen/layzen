import { createRoot, type Root } from 'react-dom/client';

import { createStyleEngine } from '../customization/styleEngine';
import { EditorApp } from './EditorApp';
import styles from './editor.css?inline';
import { createSession, type Session } from './session';

export const HOST_TAG = 'layzen-root';

// Inline !important declarations outrank every rule the page can write.
const HOST_STYLE = [
  'all: initial',
  'display: block',
  // The host's box includes empty space, which must not block the page.
  'pointer-events: none',
  'position: fixed',
  'inset: 16px 16px auto auto',
  'z-index: 2147483647',
]
  .map((declaration) => `${declaration} !important`)
  .join(';');

export interface Editor {
  isOpen: () => boolean;
  open: () => void;
  close: () => void;
  /** Closes the editor and undoes every change made with it. */
  dispose: () => void;
}

export function createEditor(session: Session = createSession(createStyleEngine())): Editor {
  let mounted: { host: HTMLElement; root: Root } | null = null;

  function open(): void {
    if (mounted) return;
    // A copy orphaned by an extension reload may have left its overlay behind.
    document.querySelectorAll(HOST_TAG).forEach((stale) => {
      stale.remove();
    });

    const host = document.createElement(HOST_TAG);
    host.style.cssText = HOST_STYLE;
    // Keeps typing in the editor from triggering the website's keyboard shortcuts.
    for (const type of ['keydown', 'keypress', 'keyup']) {
      host.addEventListener(type, (event) => {
        event.stopPropagation();
      });
    }
    const shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = styles;
    const container = document.createElement('div');
    shadow.append(style, container);
    document.documentElement.append(host);

    // The top layer keeps the toolbar above page content, whatever its z-index.
    if ('showPopover' in HTMLElement.prototype) {
      host.popover = 'manual';
      host.showPopover();
    }

    const root = createRoot(container);
    root.render(<EditorApp host={host} session={session} onClose={close} />);
    mounted = { host, root };
  }

  function close(): void {
    if (!mounted) return;
    const { host, root } = mounted;
    mounted = null;
    host.remove();
    // Deferred because React cannot unmount a root from inside its own event handler.
    queueMicrotask(() => {
      root.unmount();
    });
  }

  function dispose(): void {
    close();
    session.discard();
  }

  return { isOpen: () => mounted !== null, open, close, dispose };
}
