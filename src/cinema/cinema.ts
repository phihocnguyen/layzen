import { showControls } from './controls';

// Shows one player large on a dark backdrop. The element stays where it is in the
// page (moving it would reload frames and break players); the browser's top layer
// draws it above everything, free of its ancestors' clipping and transforms.

const ATTRIBUTE = 'data-layzen-cinema';
// Wrappers between the lifted element and its media, which must stretch with it.
const PATH_ATTRIBUTE = 'data-layzen-cinema-path';
export const DEFAULT_DIM = 0.92;

export interface Cinema {
  /** Returns false if the browser refuses to lift this element. */
  enter: (player: Element, dim?: number) => boolean;
  exit: () => void;
  isActive: () => boolean;
}

/**
 * Custom players draw their controls around the video, so take the outermost
 * wrapper that is still about the size of the video.
 */
export function playerContainer(video: Element): Element {
  const size = video.getBoundingClientRect();
  let container = video;
  for (
    let parent = video.parentElement;
    parent && parent !== document.body && parent !== document.documentElement;
    parent = parent.parentElement
  ) {
    const { width, height } = parent.getBoundingClientRect();
    if (width > size.width * 1.15 || height > size.height * 1.15) break;
    if (width >= size.width * 0.9 && height >= size.height * 0.9) container = parent;
  }
  return container;
}

function styles(ratio: number, dim: number): string {
  const target = `[${ATTRIBUTE}]:not(#layzen-none)`;
  const fill = [
    'position: fixed',
    'inset: 0',
    'margin: auto',
    'padding: 0',
    'border: 0',
    'display: block',
    'overflow: hidden',
    'background: #000',
    'transform: none',
    'translate: none',
    'min-width: 0',
    'min-height: 0',
    'max-width: none',
    'max-height: none',
    `width: min(96vw, calc(96vh * ${String(ratio)}))`,
    `height: min(92vh, calc(96vw / ${String(ratio)}))`,
  ];
  const important = (list: string[]) => list.map((item) => `${item} !important;`).join('');
  return `
    ${target}:popover-open { ${important(fill)} }
    ${target}::backdrop { background: rgb(0 0 0 / ${String(dim)}) !important; }
    ${target} [${PATH_ATTRIBUTE}] { ${important(['width: 100%', 'height: 100%', 'min-height: 0', 'max-width: none', 'max-height: none', 'margin: 0', 'padding: 0', 'top: 0', 'left: 0'])} }
    ${target} video, ${target} iframe { ${important(['width: 100%', 'height: 100%', 'max-width: none', 'max-height: none', 'object-fit: contain', 'top: 0', 'left: 0'])} }
  `;
}

export function createCinema(
  onExit: () => void = () => undefined,
  onDim: (dim: number) => void = () => undefined,
): Cinema {
  let undo: (() => void) | null = null;

  function exit(): void {
    if (!undo) return;
    const restore = undo;
    undo = null;
    restore();
    onExit();
  }

  function enter(player: Element, dim = DEFAULT_DIM): boolean {
    exit();
    if (!(player instanceof HTMLElement)) return false;

    const media = player.matches('video, iframe')
      ? player
      : (player.querySelector('video, iframe') ?? player);
    const path: Element[] = [];
    for (let node = media.parentElement; node && node !== player && media !== player; ) {
      path.push(node);
      node = node.parentElement;
    }
    const { width, height } = media.getBoundingClientRect();
    const ratio = width > 0 && height > 0 ? Math.round((width / height) * 1000) / 1000 : 16 / 9;
    const previousPopover = player.getAttribute('popover');
    const style = document.createElement('style');
    style.textContent = styles(ratio, dim);
    const root = player.getRootNode();
    // Document styles do not reach into shadow roots.
    (root instanceof ShadowRoot ? root : document.documentElement).append(style);
    player.setAttribute(ATTRIBUTE, '');
    path.forEach((node) => {
      node.setAttribute(PATH_ATTRIBUTE, '');
    });

    const restore = () => {
      if (player.isConnected && player.matches(':popover-open')) player.hidePopover();
      if (previousPopover === null) player.removeAttribute('popover');
      else player.setAttribute('popover', previousPopover);
      player.removeAttribute(ATTRIBUTE);
      path.forEach((node) => {
        node.removeAttribute(PATH_ATTRIBUTE);
      });
      style.remove();
    };
    try {
      player.setAttribute('popover', 'manual');
      player.showPopover();
    } catch {
      restore();
      return false;
    }

    const observer = new MutationObserver(() => {
      if (!player.isConnected) exit();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      exit();
    };
    window.addEventListener('keydown', onKeyDown, true);
    const removeControls = showControls({
      dim,
      video: media instanceof HTMLVideoElement ? media : null,
      onDim: (next) => {
        style.textContent = styles(ratio, next);
        onDim(next);
      },
      onExit: exit,
    });

    undo = () => {
      removeControls();
      observer.disconnect();
      window.removeEventListener('keydown', onKeyDown, true);
      restore();
    };
    return true;
  }

  return { enter, exit, isActive: () => undo !== null };
}
