// The captions, drawn over the video. Like the Cinema Mode bar they are a popover
// of their own, so they sit above the page, a lifted player and fullscreen.
import { DEFAULT_STYLE, SIZES, type CaptionStyle } from '../storage/captionStyle';

const HOST_TAG = 'layzen-captions';

/** A finished sentence stays this long: the recognizer has already heard a pause. */
const LINGER_MS = 600;
/** Captions left this long without news are cleared away. */
const STALE_MS = 3000;

const STYLE = `
  div { display: flex; justify-content: center;
    font: 500 var(--size)/1.35 system-ui, sans-serif; color: var(--color); text-align: center; }
  p { margin: 0; padding: 2px 10px; border-radius: 6px; max-width: 100%; overflow-wrap: anywhere; }
  .old { opacity: 0.7; }
  [data-look="background"] p { background: rgb(0 0 0 / var(--opacity)); }
  /* Drawn as shadows on all sides, which keeps the letters their full shape. */
  [data-look="stroke"] p { font-weight: 700; --s: var(--stroke); --n: calc(0px - var(--stroke));
    text-shadow: var(--n) var(--n) 0 #000, 0 var(--n) 0 #000, var(--s) var(--n) 0 #000,
    var(--s) 0 0 #000, var(--s) var(--s) 0 #000, 0 var(--s) 0 #000, var(--n) var(--s) 0 #000,
    var(--n) 0 0 #000; }
`;

export interface Captions {
  show: (text: string, final: boolean) => void;
  restyle: (style: CaptionStyle) => void;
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
  let look = DEFAULT_STYLE;
  box.dataset.look = look.look;
  let stale: number | undefined;

  function place(): void {
    const area = video?.isConnected ? video.getBoundingClientRect() : null;
    const usable = area && area.width > 0 && area.height > 0;
    const width = usable ? area.width : window.innerWidth;
    const left = usable ? area.left : 0;
    const bottom = usable ? Math.min(area.bottom, window.innerHeight) : window.innerHeight;
    const height = usable ? area.height : window.innerHeight;
    const fitted = Math.max(14, Math.min(34, width / 38));
    const size = Math.round(fitted * (SIZES[look.size] ?? 1));
    const top = usable ? area.top : 0;
    // Never below the video or the window.
    const edge = Math.min(top + (height * look.position) / 100, bottom);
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
      `bottom: ${String(window.innerHeight - edge)}px`,
      `--size: ${String(size)}px`,
      `--color: rgb(${look.color.join(' ')})`,
      `--opacity: ${String(look.opacity / 100)}`,
      `--stroke: ${String(look.stroke)}px`,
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

  // The sentence on screen, and how many of its words came before the latest ones.
  let words: string[] = [];
  let older = 0;

  /** One sentence at a time. The words just heard stand out from those before. */
  function draw(text: string): void {
    if (!text) {
      words = [];
      older = 0;
      box.replaceChildren();
      return;
    }
    const next = text.split(' ');
    let same = 0;
    while (same < words.length && words[same] === next[same]) same += 1;
    // A repeat of the same sentence, as when it ends, changes nothing.
    older = same < next.length ? same : Math.min(older, next.length);
    words = next;

    const shown = tail(text).split(' ');
    const fresh = Math.min(next.length - older, shown.length);
    const paragraph = document.createElement('p');
    const add = (part: string[], name: string) => {
      if (!part.length) return;
      const span = document.createElement('span');
      span.className = name;
      span.textContent = part.join(' ');
      if (paragraph.childNodes.length) paragraph.append(' ');
      paragraph.append(span);
    };
    add(shown.slice(0, shown.length - fresh), 'old');
    add(shown.slice(shown.length - fresh), 'new');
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
    restyle(style) {
      look = style;
      box.dataset.look = style.look;
      if (host.isConnected) place();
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
