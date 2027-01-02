// The captions, drawn over the video. Like the Cinema Mode bar they are a popover
// of their own, so they sit above the page, a lifted player and fullscreen.
import { DEFAULT_STYLE, SIZES, type CaptionStyle } from '../storage/captionStyle';
import { stopSpeaking } from '../ui/speech';
import { CARD_STYLE, createCard, type Define } from './card';
import type { Vocabulary } from './vocabulary';

const HOST_TAG = 'layzen-captions';

/** A finished sentence stays this long: the recognizer has already heard a pause. */
const LINGER_MS = 600;
/** Captions left this long without news are cleared away. */
const STALE_MS = 3000;
/** A finished sentence waits this long for its translation. */
const TRANSLATING_MS = 2500;

/** How long the pointer may be off a sentence and its card, as when crossing between. */
const LEAVE_MS = 500;

/** How long a translation takes to read. */
const reading = (text: string) => Math.min(8000, Math.max(2500, text.length * 60));

const STYLE = `
  .lines { display: flex; flex-direction: column; align-items: center; gap: 4px;
    font: 500 var(--size)/1.35 system-ui, sans-serif; color: var(--color); text-align: center; }
  .lines p { margin: 0; padding: 2px 10px; border-radius: 6px; max-width: 100%; overflow-wrap: anywhere; }
  .old { opacity: 0.7; }
  .vietnamese { color: var(--color-vi); }
  .english { pointer-events: auto; user-select: none; cursor: default; }
  .word { border-radius: 4px; }
  .english .word:hover, .word.chosen { background: rgb(96 165 250 / 55%); cursor: pointer; }
  [data-look="background"] p { background: rgb(0 0 0 / var(--opacity)); }
  /* Drawn as shadows on all sides, which keeps the letters their full shape. */
  [data-look="stroke"] p { font-weight: 700; --s: var(--stroke); --n: calc(0px - var(--stroke));
    text-shadow: var(--n) var(--n) 0 #000, 0 var(--n) 0 #000, var(--s) var(--n) 0 #000,
    var(--s) 0 0 #000, var(--s) var(--s) 0 #000, 0 var(--s) 0 #000, var(--n) var(--s) 0 #000,
    var(--n) 0 0 #000; }
`;

export interface Captions {
  show: (text: string, final: boolean) => void;
  /** The Vietnamese of what was heard; `final` when the sentence had ended. */
  translate: (text: string, final: boolean) => void;
  /** The lines for this moment of the video, which stay until the next ones. */
  cue: (english: string, vietnamese: string) => void;
  restyle: (style: CaptionStyle) => void;
  dispose: () => void;
}

/** Only the end of a long sentence is worth reading while it is still being said. */
export function tail(text: string, limit = 90): string {
  if (text.length <= limit) return text;
  const cut = text.slice(-limit);
  return `…${cut.slice(cut.indexOf(' ') + 1)}`;
}

/** One sentence at a time. The words just heard stand out from those before. */
function createLine(name: string, lang: string) {
  // The sentence on screen, and how many of its words came before the latest ones.
  let words: string[] = [];
  let older = 0;
  let element: HTMLParagraphElement | null = null;

  return {
    element: () => element,
    draw(text: string): void {
      if (!text) {
        words = [];
        older = 0;
        element = null;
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
      paragraph.className = name;
      paragraph.lang = lang;
      const add = (part: string[], kind: string) => {
        if (!part.length) return;
        const span = document.createElement('span');
        span.className = kind;
        // Each word is an element of its own, to be pointed at and looked up.
        part.forEach((word, index) => {
          const piece = document.createElement('span');
          piece.className = 'word';
          piece.textContent = word;
          span.append(...(index ? [' ', piece] : [piece]));
        });
        if (paragraph.childNodes.length) paragraph.append(' ');
        paragraph.append(span);
      };
      add(shown.slice(0, shown.length - fresh), 'old');
      add(shown.slice(shown.length - fresh), 'new');
      element = paragraph;
    },
  };
}

export function createCaptions(
  findVideo: () => Promise<Element | null>,
  define: Define = () => Promise.resolve({ kind: 'none' }),
  vocabulary?: Vocabulary,
): Captions {
  const host = document.createElement(HOST_TAG);
  const style = document.createElement('style');
  style.textContent = STYLE + CARD_STYLE;
  const box = document.createElement('div');
  box.className = 'lines';
  box.setAttribute('aria-live', 'off');
  host.attachShadow({ mode: 'open' }).append(style, box);

  let video: Element | null = null;
  let look = DEFAULT_STYLE;
  box.dataset.look = look.look;
  const said = createLine('english', 'en');
  const translated = createLine('vietnamese', 'vi');
  let finished = false;
  let stale: number | undefined;
  let fade: number | undefined;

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
      `--color-vi: rgb(${look.vietnameseColor.join(' ')})`,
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

  // While a word is pointed at or looked up, the sentences stand still and the
  // video waits. What is heard meanwhile is kept for afterwards.
  let held = false;
  let missedSaid: [string, boolean] | null = null;
  let missedTranslation: [string, boolean] | null = null;
  let paused: HTMLVideoElement | null = null;
  let shownCue = '';
  let card: HTMLElement | null = null;
  let leaving: number | undefined;

  /** Players often put their video inside a box, which is what was found. */
  function playingVideo(): HTMLVideoElement | undefined {
    const inside = video instanceof HTMLVideoElement ? [video] : [...(video?.querySelectorAll('video') ?? [])];
    const found = inside.length ? inside : [...document.querySelectorAll('video')];
    return found.find((candidate) => !candidate.paused);
  }

  function hold(): void {
    window.clearTimeout(leaving);
    if (held) return;
    held = true;
    window.clearTimeout(stale);
    window.clearTimeout(fade);
    const playing = playingVideo();
    if (playing) {
      paused = playing;
      playing.pause();
    }
  }

  function closeCard(): void {
    stopSpeaking();
    card?.remove();
    card = null;
    box.querySelector('.chosen')?.classList.remove('chosen');
    window.removeEventListener('keydown', onEscape, true);
  }

  function release(): void {
    window.clearTimeout(leaving);
    if (!held) return;
    held = false;
    closeCard();
    void paused?.play().catch(() => undefined);
    paused = null;
    const [said_, translation] = [missedSaid, missedTranslation];
    // Subtitle lines are drawn again on their next turn.
    shownCue = '';
    missedSaid = missedTranslation = null;
    clearAfter(STALE_MS);
    fadeAfter(STALE_MS);
    if (said_) show(...said_);
    if (translation) translate(...translation);
  }

  function leave(): void {
    window.clearTimeout(leaving);
    // Someone typing a name in the card has not left it.
    if (host.shadowRoot?.activeElement instanceof HTMLInputElement) return;
    leaving = window.setTimeout(release, LEAVE_MS);
  }

  function onEscape(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    event.stopImmediatePropagation();
    release();
  }

  function open(word: HTMLElement): void {
    hold();
    closeCard();
    word.classList.add('chosen');
    const text = (word.textContent).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}']+$/gu, '');
    if (!text) return;
    const sentence = word.closest('p')?.textContent ?? '';
    card = createCard(text, define, release, vocabulary, sentence);
    // The card stands on the captions and must not leave the top of the window.
    const room = host.getBoundingClientRect().top - 20;
    if (room > 0) card.style.maxHeight = `${String(Math.max(150, Math.min(440, room)))}px`;
    card.addEventListener('pointerenter', hold);
    card.addEventListener('pointerleave', leave);
    host.shadowRoot?.append(card);
    window.addEventListener('keydown', onEscape, true);
  }

  // Clicks and typing here are not for the page or its player, whose shortcuts
  // would otherwise answer to the letters typed in the card.
  const own = ['click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'keydown', 'keyup', 'keypress'];
  for (const type of own) {
    host.addEventListener(type, (event) => {
      event.stopPropagation();
    });
  }
  box.addEventListener('dblclick', (event) => {
    const word = (event.target as Element).closest<HTMLElement>('.english .word');
    if (word) open(word);
  });

  function show(text: string, final: boolean): void {
    mount();
    if (held) {
      missedSaid = [text, final];
      return;
    }
    finished = final;
    said.draw(text);
    render();
    place();
    const waits = look.vietnamese ? TRANSLATING_MS : LINGER_MS;
    clearAfter(final ? waits : STALE_MS);
  }

  function translate(text: string, final: boolean): void {
    mount();
    if (held) {
      missedTranslation = [text, final];
      return;
    }
    translated.draw(text);
    render();
    place();
    // Unless a newer sentence has started, the two leave together.
    if (final && finished && said.element()) clearAfter(reading(text));
    fadeAfter(final ? reading(text) : STALE_MS + TRANSLATING_MS);
  }

  function cue(english: string, vietnamese: string): void {
    const next = `${english}\n${vietnamese}`;
    if (held || next === shownCue) return;
    shownCue = next;
    mount();
    window.clearTimeout(stale);
    window.clearTimeout(fade);
    // A new line is not a continuation of the one before.
    said.draw('');
    translated.draw('');
    said.draw(english);
    translated.draw(vietnamese);
    render();
    place();
  }

  /** The lines the user chose, what is said above its translation. */
  function render(): void {
    const lines: HTMLElement[] = [];
    const english = said.element();
    const vietnamese = translated.element();
    if (english && look.english) {
      english.addEventListener('pointerenter', hold);
      english.addEventListener('pointerleave', leave);
      lines.push(english);
    }
    if (vietnamese && look.vietnamese) lines.push(vietnamese);
    box.replaceChildren(...lines);
  }

  function clearAfter(ms: number): void {
    window.clearTimeout(stale);
    stale = window.setTimeout(() => {
      said.draw('');
      render();
    }, ms);
  }

  function fadeAfter(ms: number): void {
    window.clearTimeout(fade);
    fade = window.setTimeout(() => {
      translated.draw('');
      render();
    }, ms);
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
    show,
    translate,
    cue,
    restyle(style) {
      look = style;
      box.dataset.look = style.look;
      render();
      if (host.isConnected) place();
    },
    dispose() {
      release();
      window.clearInterval(follow);
      window.clearTimeout(stale);
      window.clearTimeout(fade);
      window.removeEventListener('resize', raise);
      document.removeEventListener('fullscreenchange', raise);
      window.removeEventListener('scroll', place, true);
      host.remove();
    },
  };
}
