import { createCaptionSettings, SETTINGS_STYLE } from '../caption/settings';
import { createSeek } from './seek';

// The bar shown during Cinema Mode. Plain DOM, so it adds little to the content script.
const HOST_TAG = 'layzen-cinema-controls';

export interface ControlOptions {
  /** Null when the video is out of reach, as inside a cross-origin frame. */
  video: HTMLVideoElement | null;
  onExit: () => void;
}

const STYLE = `
  .bar { display: flex; align-items: center; gap: 14px; padding: 7px 8px; border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 16%); background: rgb(15 23 42 / 92%); color: #e2e8f0;
    backdrop-filter: blur(12px); box-shadow: 0 10px 30px rgb(0 0 0 / 50%);
    font: 500 13px/20px system-ui, sans-serif; white-space: nowrap; }
  /* Faded until it is pointed at or used, so that it does not draw the eye. */
  .bar { opacity: 0.25; filter: blur(2px); transition: opacity 0.2s, filter 0.2s; }
  .bar:hover, .bar:has(:focus-visible), .bar:has([aria-expanded="true"]) { opacity: 1; filter: none; }
  .bar button { cursor: pointer; border: 0; border-radius: 999px; padding: 6px 16px; min-width: 68px;
    background: rgb(255 255 255 / 10%); color: inherit; font: inherit; }
  .bar button:hover { background: rgb(255 255 255 / 16%); }
  .bar > button:last-child { background: #2563eb; color: #fff; }
  .bar > button:last-child:hover { background: #60a5fa; }
  .bar button[aria-expanded="true"] { background: rgb(96 165 250 / 32%); }
  .bar button:focus-visible, .bar input:focus-visible { outline: 2px solid #60a5fa; outline-offset: 2px; }
  .bar input { accent-color: #60a5fa; cursor: pointer; }
  input.seek { width: min(360px, 28vw); }
  .bar span { display: flex; align-items: center; gap: 10px; }
  .bar span button { min-width: 0; padding: 6px 10px; }
  .bar output { min-width: 84px; font-variant-numeric: tabular-nums; }
`;

export interface Controls {
  /** Closes the settings if they are open, and says whether they were. */
  closeSettings: () => boolean;
  remove: () => void;
}

/** Adds the bar above the player. */
export function showControls({ video, onExit }: ControlOptions): Controls {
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
  style.textContent = STYLE + SETTINGS_STYLE;
  const bar = document.createElement('div');
  bar.className = 'bar';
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
    bar.append(createSeek(video, events.signal));
  }

  let settings: HTMLElement | null = null;
  const toggle = button('Subtitles', () => {
    if (settings && !settings.hidden) {
      closeSettings();
      return;
    }
    if (!settings) {
      settings = createCaptionSettings(closeSettings);
      root.append(settings);
    }
    settings.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    // Shown again, to be drawn above any caption already on the screen.
    host.hidePopover();
    host.showPopover();
  });
  toggle.setAttribute('aria-label', 'Subtitle settings');
  toggle.setAttribute('aria-expanded', 'false');

  function closeSettings(): boolean {
    if (!settings || settings.hidden) return false;
    settings.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    return true;
  }

  button('Exit', onExit).setAttribute('aria-label', 'Exit Cinema Mode');

  const root = host.attachShadow({ mode: 'closed' });
  root.append(style, bar);
  document.documentElement.append(host);
  // Shown after the player, so it is drawn above it.
  host.setAttribute('popover', 'manual');
  host.showPopover();

  return {
    closeSettings,
    remove: () => {
      events.abort();
      host.remove();
    },
  };
}
