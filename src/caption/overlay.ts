// The captions, drawn over the video. Like the Cinema Mode bar they are a popover
// of their own, so they sit above the page, a lifted player and fullscreen.
const HOST_TAG = 'layzen-captions';

/** A finished sentence stays this long: the recognizer has already heard a pause. */
const LINGER_MS = 600;
/** Captions left this long without news are cleared away. */
const STALE_MS = 3000;

const STYLE = `
  div { display: flex; justify-content: center;
    font: 500 var(--size)/1.35 system-ui, sans-serif; color: #fff; text-align: center; }
  p { margin: 0; padding: 2px 10px; border-radius: 6px; background: rgb(0 0 0 / 75%);
    max-width: 100%; overflow-wrap: anywhere; }
`;

export interface Captions {
  show: (text: string, final: boolean) => void;
  dispose: () => void;
}

/** Only the end of a long sentence is worth reading while it is still being said. */
export function tail(text: string, limit = 90): string {
  if (text.length <= limit) return text;
  const cut = text.slice(-limit);
  return `…${cut.slice(cut.indexOf(' ') + 1)}`;
}

export function createCaptions(findVideo: () => Promise<Element | null>): Captions {
  const host = document.createElement(HOST_TAG);
  const style = document.createElement('style');
  style.textContent = STYLE;
  const box = document.createElement('div');
  box.setAttribute('aria-live', 'off');
  host.attachShadow({ mode: 'open' }).append(style, box);

  let video: Element | null = null;
  let stale: number | undefined;

  function place(): void {
    const area = video?.isConnected ? video.getBoundingClientRect() : null;
    const usable = area && area.width > 0 && area.height > 0;
    const width = usable ? area.width : window.innerWidth;
    const left = usable ? area.left : 0;
    const bottom = usable ? Math.min(area.bottom, window.innerHeight) : window.innerHeight;
    const height = usable ? area.height : window.innerHeight;
    const size = Math.max(14, Math.min(34, Math.round(width / 38)));
    const rules = [
      'all: initial',
      'position: fixed',
      'margin: 0',
      'padding: 0',
      'border: 0',
      'background: transparent',
      'overflow: visible',
      'pointer-events: none',
      'z-index: 2147483647',
      `left: ${String(left + width * 0.08)}px`,
      `width: ${String(width * 0.84)}px`,
      'right: auto',
      'top: auto',
      // Above the controls most players show along their lower edge.
      `bottom: ${String(window.innerHeight - bottom + height * 0.11)}px`,
      `--size: ${String(size)}px`,
    ];
    host.style.cssText = rules.map((rule) => `${rule} !important`).join(';');
  }

  /** Whatever entered the top layer last is drawn on top, so enter it again. */
  function raise(): void {
    if (!host.isConnected) return;
    if (host.matches(':popover-open')) host.hidePopover();
    host.showPopover();
    place();
  }

  function mount(): void {
    if (host.isConnected) return;
    document.documentElement.append(host);
    host.setAttribute('popover', 'manual');
    raise();
  }

  /** One sentence at a time: a new one takes the place of the last. */
  function draw(text: string): void {
    if (!text) {
      box.replaceChildren();
      return;
    }
    const paragraph = document.createElement('p');
    paragraph.textContent = tail(text);
    box.replaceChildren(paragraph);
  }

  const follow = window.setInterval(() => {
    void findVideo().then((found) => {
      video = found;
      place();
    });
  }, 1000);
  // Cinema Mode announces itself with a resize; both it and fullscreen cover the page.
  window.addEventListener('resize', raise);
  document.addEventListener('fullscreenchange', raise);
  window.addEventListener('scroll', place, true);
  void findVideo().then((found) => {
    video = found;
    place();
  });

  return {
    show(text, final) {
      mount();
      draw(text);
      place();
      window.clearTimeout(stale);
      stale = window.setTimeout(
        () => {
          draw('');
        },
        final ? LINGER_MS : STALE_MS,
      );
    },
    dispose() {
      window.clearInterval(follow);
      window.clearTimeout(stale);
      window.removeEventListener('resize', raise);
      document.removeEventListener('fullscreenchange', raise);
      window.removeEventListener('scroll', place, true);
      host.remove();
    },
  };
}
