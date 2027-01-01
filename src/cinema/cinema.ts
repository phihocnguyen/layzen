import { showControls } from './controls';

// Shows one player large on a dark backdrop. The element stays where it is in the
// page (moving it would reload frames and break players); the browser's top layer
// draws it above everything, free of its ancestors' clipping and transforms.

const ATTRIBUTE = 'data-layzen-cinema';
// Wrappers between the lifted element and its media, which must stretch with it.
const PATH_ATTRIBUTE = 'data-layzen-cinema-path';
// The chat, or another panel, shown to the right of the player.
const SIDE_ATTRIBUTE = 'data-layzen-cinema-side';
const SIDE_WIDTH = 'min(360px, 32vw)';
const SIDE_MARGIN = '16px';
// Space under the player for the controls bar, so the two never overlap.
const BAR_SPACE = '64px';
const PLAYER_HEIGHT = '(100vh - 96px)';
export const DEFAULT_DIM = 0.92;

export interface Cinema {
  /** Returns false if the browser refuses to lift this element. */
  enter: (player: Element, dim?: number, side?: HTMLElement | null) => boolean;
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

const important = (list: string[]) => list.map((item) => `${item} !important;`).join('');

function styles(ratio: number, dim: number, hasSide: boolean): string {
  // The width left for the player.
  const taken = `calc(${SIDE_WIDTH} + ${SIDE_MARGIN} + ${SIDE_MARGIN})`;
  const room = hasSide ? `(100vw - ${SIDE_WIDTH} - ${SIDE_MARGIN} - ${SIDE_MARGIN})` : '100vw';
  const target = `[${ATTRIBUTE}]:not(#layzen-none)`;
  const fill = [
    'position: fixed',
    `inset: 0 ${hasSide ? taken : '0'} ${BAR_SPACE} 0`,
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
    `width: min(calc(${room} * 0.96), calc(${PLAYER_HEIGHT} * ${String(ratio)}))`,
    `height: min(calc${PLAYER_HEIGHT}, calc(${room} * 0.96 / ${String(ratio)}))`,
  ];
  const side = `[${SIDE_ATTRIBUTE}]:not(#layzen-none)`;
  const panel = [
    'position: fixed',
    `inset: 4vh ${SIDE_MARGIN} 4vh auto`,
    'margin: 0',
    'padding: 0',
    'border: 0',
    'display: flex',
    'flex-direction: column',
    `width: ${SIDE_WIDTH}`,
    'height: 92vh',
    'min-height: 0',
    'max-width: none',
    'max-height: none',
    'transform: none',
    'overflow: hidden',
  ];
  const stretch = ['width: 100%', 'height: 100%', 'min-height: 0', 'max-height: none'];
  // The panel's own backdrop must not darken the player a second time.
  const sideRules = `
    ${side}:popover-open { ${important(panel)} }
    ${side}::backdrop { background: transparent !important; }
    ${side} iframe { ${important(stretch)} }
  `;
  return `
    ${hasSide ? sideRules : ''}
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

  function enter(player: Element, dim = DEFAULT_DIM, side: HTMLElement | null = null): boolean {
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
    style.textContent = styles(ratio, dim, !!side);
    const root = player.getRootNode();
    // Document styles do not reach into shadow roots.
    (root instanceof ShadowRoot ? root : document.documentElement).append(style);
    player.setAttribute(ATTRIBUTE, '');
    path.forEach((node) => {
      node.setAttribute(PATH_ATTRIBUTE, '');
    });

    const previousSidePopover = side?.getAttribute('popover') ?? null;
    const restore = () => {
      if (side) {
        if (side.isConnected && side.matches(':popover-open')) side.hidePopover();
        if (previousSidePopover === null) side.removeAttribute('popover');
        else side.setAttribute('popover', previousSidePopover);
        side.removeAttribute(SIDE_ATTRIBUTE);
      }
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
      if (side) {
        side.setAttribute(SIDE_ATTRIBUTE, '');
        side.setAttribute('popover', 'manual');
        side.showPopover();
      }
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
        style.textContent = styles(ratio, next, !!side);
        onDim(next);
      },
      onExit: exit,
    });

    // Players size their own controls from script, which listens for this.
    window.dispatchEvent(new Event('resize'));

    undo = () => {
      removeControls();
      observer.disconnect();
      window.removeEventListener('keydown', onKeyDown, true);
      restore();
      window.dispatchEvent(new Event('resize'));
    };
    return true;
  }

  return { enter, exit, isActive: () => undo !== null };
}
