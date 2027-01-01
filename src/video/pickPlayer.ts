import { startPicker } from '../editor/startPicker';

const HOST_TAG = 'layzen-picker';

const FIXED = 'all: initial; position: fixed; pointer-events: none; z-index: 2147483647;';

/**
 * Lets the user click the video player. Escape cancels. The page is not changed
 * beyond an outline and a hint, which are removed afterwards.
 */
export function pickPlayer(onPick: (element: Element) => void): () => void {
  document.querySelectorAll(HOST_TAG).forEach((stale) => {
    stale.remove();
  });
  const host = document.createElement(HOST_TAG);
  const outline = document.createElement('div');
  const hint = document.createElement('div');
  hint.setAttribute('role', 'status');
  hint.textContent = 'Layzen: click the video player, or press Escape to cancel.';
  hint.style.cssText = `${FIXED} top: 16px; left: 50%; transform: translateX(-50%); padding: 8px 12px; border-radius: 8px; background: #db2777; color: white; font: 14px/20px sans-serif;`;
  outline.style.cssText = `${FIXED} display: none; border: 3px solid #ec4899; box-sizing: border-box;`;
  host.attachShadow({ mode: 'open' }).append(outline, hint);
  document.documentElement.append(host);

  const stopPicker = startPicker(host, {
    onHover: (element) => {
      const box = element?.getBoundingClientRect();
      outline.style.display = box ? 'block' : 'none';
      if (!box) return;
      outline.style.top = `${String(box.top)}px`;
      outline.style.left = `${String(box.left)}px`;
      outline.style.width = `${String(box.width)}px`;
      outline.style.height = `${String(box.height)}px`;
    },
    onSelect: (element) => {
      // Deferred so the rest of this click is still suppressed.
      setTimeout(stop);
      onPick(element);
    },
  });

  function onKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    stop();
  }
  window.addEventListener('keydown', onKeyDown, true);

  function stop(): void {
    stopPicker();
    window.removeEventListener('keydown', onKeyDown, true);
    host.remove();
  }
  return stop;
}
