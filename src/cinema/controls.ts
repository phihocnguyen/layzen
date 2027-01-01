// The bar shown during Cinema Mode. Plain DOM, so it adds little to the content script.
const HOST_TAG = 'layzen-cinema-controls';

export interface ControlOptions {
  dim: number;
  /** Null when the video is out of reach, as inside a cross-origin frame. */
  video: HTMLVideoElement | null;
  onDim: (dim: number) => void;
  onExit: () => void;
}

const STYLE = `
  div { display: flex; align-items: center; gap: 12px; padding: 8px 12px; border-radius: 8px;
    background: #020617; color: #f1f5f9; font: 14px/20px sans-serif; white-space: nowrap; }
  button { cursor: pointer; border: 0; border-radius: 6px; padding: 4px 10px; background: #1e293b;
    color: inherit; font: inherit; }
  button:focus-visible, input:focus-visible { outline: 2px solid #818cf8; outline-offset: 2px; }
  label { display: flex; align-items: center; gap: 8px; }
`;

/** Adds the bar above the player and returns a function that removes it. */
export function showControls({ dim, video, onDim, onExit }: ControlOptions): () => void {
  const host = document.createElement(HOST_TAG);
  host.style.cssText = [
    'all: initial',
    'position: fixed',
    'inset: auto auto 12px 50%',
    'transform: translateX(-50%)',
    'z-index: 2147483647',
    'overflow: visible',
  ]
    .map((item) => `${item} !important`)
    .join(';');
  const style = document.createElement('style');
  style.textContent = STYLE;
  const bar = document.createElement('div');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Cinema Mode');

  const button = (label: string, onClick: () => void) => {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.addEventListener('click', onClick);
    bar.append(element);
    return element;
  };

  const events = new AbortController();
  if (video) {
    const playPause = button('', () => {
      if (video.paused) void video.play().catch(() => undefined);
      else video.pause();
    });
    const update = () => {
      playPause.textContent = video.paused ? 'Play' : 'Pause';
    };
    update();
    video.addEventListener('play', update, { signal: events.signal });
    video.addEventListener('pause', update, { signal: events.signal });
  }

  const label = document.createElement('label');
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0.5';
  slider.max = '1';
  slider.step = '0.02';
  slider.value = String(dim);
  slider.addEventListener('input', () => {
    onDim(Number(slider.value));
  });
  label.append('Darkness', slider);
  bar.append(label);
  button('Exit', onExit).setAttribute('aria-label', 'Exit Cinema Mode');

  host.attachShadow({ mode: 'closed' }).append(style, bar);
  document.documentElement.append(host);
  // Shown after the player, so it is drawn above it.
  host.setAttribute('popover', 'manual');
  host.showPopover();

  return () => {
    events.abort();
    host.remove();
  };
}
