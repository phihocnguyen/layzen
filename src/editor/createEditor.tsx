import { createRoot, type Root } from 'react-dom/client';

import styles from './editor.css?inline';
import { Toolbar } from './Toolbar';

export const HOST_TAG = 'layzen-root';

// Inline !important declarations outrank every rule the page can write.
const HOST_STYLE = [
  'all: initial',
  'display: block',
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
}

export function createEditor(): Editor {
  let mounted: { host: HTMLElement; root: Root } | null = null;

  function onKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    close();
  }

  function open(): void {
    if (mounted) return;
    // A copy orphaned by an extension reload may have left its overlay behind.
    document.querySelectorAll(HOST_TAG).forEach((stale) => {
      stale.remove();
    });

    const host = document.createElement(HOST_TAG);
    host.style.cssText = HOST_STYLE;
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
    root.render(<Toolbar onClose={close} />);
    window.addEventListener('keydown', onKeyDown, true);
    mounted = { host, root };
  }

  function close(): void {
    if (!mounted) return;
    const { host, root } = mounted;
    mounted = null;
    window.removeEventListener('keydown', onKeyDown, true);
    host.remove();
    // Deferred because React cannot unmount a root from inside its own event handler.
    queueMicrotask(() => {
      root.unmount();
    });
  }

  return { isOpen: () => mounted !== null, open, close };
}
