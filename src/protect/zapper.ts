// Click a banner to remove it. A clear sheet over the page takes the clicks, so
// that banners in frames can be picked too and no advert link is followed.

const HOST_TAG = 'layzen-zapper';
const PLAYERS = '.html5-video-player, .video-js, .jwplayer, .plyr, .dplayer, .artplayer, .xgplayer';

const STYLE = `
  .sheet { position: fixed; inset: 0; cursor: crosshair; }
  .outline { position: fixed; display: none; box-sizing: border-box; pointer-events: none;
    border: 3px solid #f43f5e; background: rgb(244 63 94 / 18%); }
  .bar { position: fixed; top: 16px; left: 50%; transform: translateX(-50%); display: flex;
    align-items: center; gap: 10px; padding: 8px 10px 8px 14px; border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 12%); background: #0f172a; color: #e2e8f0;
    font: 500 13px/20px system-ui, sans-serif; white-space: nowrap;
    box-shadow: 0 10px 30px rgb(0 0 0 / 45%); }
  button { cursor: pointer; border: 0; border-radius: 999px; padding: 5px 14px; color: inherit;
    font: inherit; background: rgb(255 255 255 / 10%); }
  button:last-child { background: #4f46e5; color: #fff; }
  button:focus-visible { outline: 2px solid #818cf8; outline-offset: 2px; }
`;

/** The video and whatever holds it must never be removed. */
function removable(element: Element): boolean {
  return !(
    element === document.documentElement ||
    element === document.body ||
    element.tagName.startsWith('LAYZEN-') ||
    element.matches(`video, iframe[allowfullscreen], ${PLAYERS}`) ||
    element.querySelector('video, iframe[allowfullscreen]')
  );
}

/** What the user means by clicking here: the top thing, with its close-fitting wrappers. */
export function bannerAt(x: number, y: number): Element | null {
  let found: Element | null = null;
  for (const element of document.elementsFromPoint(x, y)) {
    if (element.tagName.startsWith('LAYZEN-')) continue;
    // Reaching the video means nothing is lying over this point.
    if (!removable(element)) return null;
    found = element;
    break;
  }
  if (!found) return null;

  let size = found.getBoundingClientRect();
  for (let parent = found.parentElement; parent && removable(parent); parent = parent.parentElement) {
    const box = parent.getBoundingClientRect();
    if (box.width > size.width * 1.25 || box.height > size.height * 1.25) break;
    found = parent;
    size = box;
  }
  return found;
}

export interface ZapperActions {
  onRemove: (element: Element) => void;
  onUndo: () => void;
}

/** Runs until Done or Escape. Returns a function that ends it. */
export function startZapper({ onRemove, onUndo }: ZapperActions): () => void {
  document.querySelectorAll(HOST_TAG).forEach((stale) => {
    stale.remove();
  });
  const host = document.createElement(HOST_TAG);
  host.style.cssText = [
    'all: initial',
    'position: fixed',
    'inset: 0',
    'width: 100%',
    'height: 100%',
    'z-index: 2147483647',
    'background: transparent',
  ]
    .map((item) => `${item} !important`)
    .join(';');

  const make = (tag: string, className: string) => {
    const element = document.createElement(tag);
    element.className = className;
    return element;
  };
  const style = document.createElement('style');
  style.textContent = STYLE;
  const sheet = make('div', 'sheet');
  const outline = make('div', 'outline');
  const bar = make('div', 'bar');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Remove banners');
  bar.append('Click a banner to remove it');
  const button = (label: string, run: () => void) => {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.addEventListener('click', run);
    bar.append(element);
  };

  /** Looks under the sheet, which has to stand aside for the moment. */
  const under = (x: number, y: number) => {
    host.style.setProperty('visibility', 'hidden', 'important');
    const found = bannerAt(x, y);
    host.style.removeProperty('visibility');
    return found;
  };
  const show = (element: Element | null) => {
    const box = element?.getBoundingClientRect();
    outline.style.display = box ? 'block' : 'none';
    if (!box) return;
    outline.style.left = `${String(box.left)}px`;
    outline.style.top = `${String(box.top)}px`;
    outline.style.width = `${String(box.width)}px`;
    outline.style.height = `${String(box.height)}px`;
  };

  sheet.addEventListener('pointermove', (event) => {
    show(under(event.clientX, event.clientY));
  });
  sheet.addEventListener('click', (event) => {
    const element = under(event.clientX, event.clientY);
    if (!element) return;
    show(null);
    onRemove(element);
  });

  // Nothing done to the sheet or the bar reaches the page underneath.
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click']) {
    host.addEventListener(type, (event) => {
      event.stopPropagation();
    });
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    stop();
  }
  function stop(): void {
    window.removeEventListener('keydown', onKeyDown, true);
    host.remove();
  }

  button('Undo', onUndo);
  button('Done', stop);
  host.attachShadow({ mode: 'open' }).append(style, sheet, outline, bar);
  document.documentElement.append(host);
  // The top layer puts the sheet above everything, Cinema Mode included.
  host.setAttribute('popover', 'manual');
  host.showPopover();
  window.addEventListener('keydown', onKeyDown, true);
  return stop;
}
