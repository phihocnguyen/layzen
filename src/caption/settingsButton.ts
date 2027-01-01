// Outside Cinema Mode there is no bar, so the subtitle settings open from a
// button in the corner of the video.
import { createCaptionSettings, SETTINGS_STYLE } from './settings';

const HOST_TAG = 'layzen-caption-settings';
const INSET = 10;

const STYLE = `
  .toggle { cursor: pointer; border: 1px solid rgb(255 255 255 / 16%); border-radius: 999px;
    padding: 6px 16px; background: rgb(15 23 42 / 92%); color: #e2e8f0;
    font: 500 13px/20px system-ui, sans-serif; opacity: 0.5; transition: opacity 0.2s; }
  .toggle:hover, .toggle:focus-visible, .toggle[aria-expanded="true"] { opacity: 1; }
  .toggle:focus-visible { outline: 2px solid #60a5fa; outline-offset: 2px; }
  .settings { top: calc(100% + 8px); bottom: auto; }
`;

/** Adds the button and returns a function that removes it. */
export function showSettingsButton(findVideo: () => Promise<Element | null>): () => void {
  const host = document.createElement(HOST_TAG);
  const style = document.createElement('style');
  style.textContent = SETTINGS_STYLE + STYLE;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'toggle';
  toggle.textContent = 'Subtitles';
  toggle.setAttribute('aria-label', 'Subtitle settings');
  toggle.setAttribute('aria-expanded', 'false');
  const root = host.attachShadow({ mode: 'open' });
  root.append(style, toggle);

  let video: Element | null = null;
  let panel: HTMLElement | null = null;

  function place(): void {
    const area = video?.isConnected ? video.getBoundingClientRect() : null;
    const usable = area && area.width > 0 && area.height > 0;
    const width = document.documentElement.clientWidth || window.innerWidth;
    const top = usable ? area.top : 0;
    const right = usable ? area.right : width;
    // Cinema Mode has the button on its bar.
    const hidden =
      !!document.querySelector('[data-layzen-cinema]') ||
      (!!usable && (area.bottom < 0 || area.top > window.innerHeight));
    const rules = [
      'all: initial',
      'position: fixed',
      'margin: 0',
      'padding: 0',
      'border: 0',
      'background: transparent',
      'overflow: visible',
      'z-index: 2147483647',
      'left: auto',
      'bottom: auto',
      `top: ${String(Math.max(top, 0) + INSET)}px`,
      `right: ${String(Math.max(width - right, 0) + INSET)}px`,
      ...(hidden ? ['display: none'] : []),
    ];
    host.style.cssText = rules.map((rule) => `${rule} !important`).join(';');
  }

  /** Enter the top layer again, above whatever entered it since. */
  function raise(): void {
    if (host.matches(':popover-open')) host.hidePopover();
    host.showPopover();
    place();
  }

  function close(): void {
    panel?.remove();
    panel = null;
    toggle.setAttribute('aria-expanded', 'false');
  }

  toggle.addEventListener('click', () => {
    if (panel) {
      close();
      return;
    }
    // Built anew each time, to show what was last chosen.
    panel = createCaptionSettings(close);
    panel.hidden = false;
    root.append(panel);
    toggle.setAttribute('aria-expanded', 'true');
    raise();
  });
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && panel) close();
  };

  const look = () => {
    void findVideo().then((found) => {
      video = found;
      place();
    });
  };
  document.documentElement.append(host);
  host.setAttribute('popover', 'manual');
  raise();
  look();
  const follow = window.setInterval(look, 1000);
  window.addEventListener('resize', raise);
  document.addEventListener('fullscreenchange', raise);
  window.addEventListener('scroll', place, true);
  window.addEventListener('keydown', onKeyDown, true);

  return () => {
    window.clearInterval(follow);
    window.removeEventListener('resize', raise);
    document.removeEventListener('fullscreenchange', raise);
    window.removeEventListener('scroll', place, true);
    window.removeEventListener('keydown', onKeyDown, true);
    host.remove();
  };
}
