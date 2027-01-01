// Recolors a page element by element: light backgrounds and dark text are changed,
// while whatever is already dark, and every picture and video, stays as it is.
import { brightness, darkBackground, darkBorder, lightText, parseRgb, type Color } from './colors';

const SHEET = 'data-layzen-dark';
const TONE = 'data-layzen-tone';
const UNTOUCHED = 'head, head *, script, style, noscript, template, br, img, picture, source, video, canvas, iframe, embed, object, svg image';
const SIDES = ['top', 'right', 'bottom', 'left'];
// Pages that change constantly are caught up with in batches.
const DELAY = 100;

/** What an element sits on: a background we darkened, one already dark, or a light one we kept. */
interface Context {
  surface: 'darkened' | 'dark' | 'light';
  /** Whether something around it was darkened, so inherited text colors have changed. */
  under: boolean;
}

export interface DarkMode {
  set: (enabled: boolean) => void;
  /** Restores the page and stops watching it. */
  stop: () => void;
}

/** `framed` is for a page inside a frame, which lets the darkened page around it show through. */
export function createDarkMode(page: Document = document, framed = false): DarkMode {
  const view = page.defaultView;
  let enabled = false;
  let sheet: HTMLStyleElement | null = null;
  let observer: MutationObserver | null = null;
  let waiting: MutationObserver | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let painter: OffscreenCanvasRenderingContext2D | null = null;
  const rules = new Map<string, number>();
  const contexts = new WeakMap<Element, Context>();
  const changed = new Map<Element, boolean>();
  const frames = new Map<HTMLIFrameElement, { dark: DarkMode; load: () => void }>();

  /** Other color spaces, such as oklch, are converted by painting one pixel. */
  function read(value: string): Color | null {
    const simple = parseRgb(value);
    if (simple || !value || typeof OffscreenCanvas === 'undefined') return simple;
    painter ??= new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
    if (!painter) return null;
    painter.clearRect(0, 0, 1, 1);
    painter.fillStyle = 'transparent';
    painter.fillStyle = value;
    painter.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0, a = 0] = painter.getImageData(0, 0, 1, 1).data;
    return { r, g, b, a: a / 255 };
  }

  const styleOf = (element: Element) => (view as Window).getComputedStyle(element);
  const hasImage = (style: CSSStyleDeclaration) => /url\(|gradient\(/.test(style.backgroundImage);
  const isPainted = (element: Element) => {
    const style = styleOf(element);
    return (read(style.backgroundColor)?.a ?? 0) > 0 || hasImage(style);
  };

  /** The browser's own canvas behind a page that paints neither root element. */
  function canvas(): Context & { paint: boolean } {
    const { body, documentElement: root } = page;
    if (isPainted(root) || isPainted(body)) return { surface: 'light', under: false, paint: false };
    // Light text means the browser is already drawing a dark canvas.
    const text = read(styleOf(body).color);
    if (text && brightness(text) >= 0.55) return { surface: 'dark', under: false, paint: false };
    return { surface: 'darkened', under: true, paint: !framed };
  }

  function contextOf(element: Element): Context {
    const parent = element.parentElement;
    if (!parent) return canvas();
    return contexts.get(parent) ?? contextOf(parent);
  }

  /** The declarations one element needs. Nothing is written while these are read. */
  function decide(element: Element): string {
    const style = styleOf(element);
    const outer = contextOf(element);
    const background = read(style.backgroundColor);
    const replaced = background && darkBackground(background);
    let surface = outer.surface;
    if (background && background.a >= 0.5) {
      surface = replaced ? 'darkened' : brightness(background) >= 0.55 ? 'light' : 'dark';
    } else if (hasImage(style)) {
      // What an image looks like is unknown, so its text is left alone.
      surface = 'light';
    }
    const paint = element === page.documentElement && canvas().paint;
    if (paint) surface = 'darkened';
    const under = outer.under || surface === 'darkened';
    contexts.set(element, { surface, under });

    const declarations: string[] = [];
    const add = (property: string, value: string | null | undefined) => {
      if (value) declarations.push(`${property}: ${value} !important`);
    };
    add('background-color', paint ? 'rgb(20, 20, 20)' : replaced);
    const color = read(style.color);
    // Stated even when unchanged, or a light color would be inherited onto a light box.
    if (under && color) add('color', (surface === 'darkened' && lightText(color)) || style.color);
    if (surface === 'darkened') {
      for (const side of SIDES) {
        if (!parseFloat(style.getPropertyValue(`border-${side}-width`))) continue;
        const border = read(style.getPropertyValue(`border-${side}-color`));
        add(`border-${side}-color`, border && darkBorder(border));
      }
      if (element.namespaceURI === 'http://www.w3.org/2000/svg') {
        const fill = read(style.getPropertyValue('fill'));
        add('fill', fill && lightText(fill));
      }
    }
    return declarations.join('; ');
  }

  function tone(element: Element, declarations: string): void {
    if (!declarations || !sheet?.sheet) {
      element.removeAttribute(TONE);
      return;
    }
    let id = rules.get(declarations);
    if (id === undefined) {
      id = rules.size;
      rules.set(declarations, id);
      // Stronger than a site's class rules, weaker than the user's own edits.
      sheet.sheet.insertRule(
        `:is(html, html *)[${TONE}="${String(id)}"] { ${declarations} }`,
        sheet.sheet.cssRules.length,
      );
    }
    element.setAttribute(TONE, String(id));
  }

  const wanted = (element: Element) =>
    !element.matches(UNTOUCHED) &&
    !element.localName.startsWith('layzen-') &&
    !element.hasAttribute(SHEET);

  /** Frames from the same site, such as a live chat, are recolored from here. */
  function adopt(frame: HTMLIFrameElement): void {
    if (frames.has(frame)) return;
    const entry = {
      dark: { set: () => undefined, stop: () => undefined } as DarkMode,
      // A frame that navigates has a new document.
      load: () => {
        entry.dark.stop();
        // Another site's document cannot be read, and is left as it is.
        const inner = frame.contentDocument;
        if (!inner) return;
        entry.dark = createDarkMode(inner, true);
        entry.dark.set(true);
      },
    };
    frames.set(frame, entry);
    frame.addEventListener('load', entry.load);
    entry.load();
  }

  function release(frame: HTMLIFrameElement): void {
    const entry = frames.get(frame);
    if (!entry) return;
    frame.removeEventListener('load', entry.load);
    entry.dark.stop();
    frames.delete(frame);
  }

  function paint(elements: Element[]): void {
    for (const element of elements) {
      if (element.localName === 'iframe') adopt(element as HTMLIFrameElement);
    }
    const decided = elements.filter(wanted).map((element) => [element, decide(element)] as const);
    decided.forEach(([element, declarations]) => {
      tone(element, declarations);
    });
  }

  const everything = () => [page.documentElement, ...page.documentElement.querySelectorAll('*')];

  /** Reads the elements' own colors again, without Layzen's on top of them. */
  function repaint(elements: Element[]): void {
    // Transitions would otherwise animate from the light colors on every reading.
    const still = page.createElement('style');
    still.setAttribute(SHEET, '');
    still.textContent = '*, *::before, *::after { transition: none !important; }';
    page.documentElement.append(still);
    elements.forEach((element) => {
      element.removeAttribute(TONE);
    });
    paint(elements);
    // Makes the browser settle the colors before transitions come back.
    styleOf(page.body).getPropertyValue('color');
    still.remove();
  }

  function flush(): void {
    timer = undefined;
    const elements = new Set<Element>();
    for (const [element, deep] of changed) {
      if (!element.isConnected) continue;
      elements.add(element);
      if (deep) element.querySelectorAll('*').forEach((child) => elements.add(child));
    }
    // What the body paints decides whether the canvas behind it needs painting.
    if (elements.has(page.body)) {
      const ordered = [page.documentElement, ...elements];
      elements.clear();
      ordered.forEach((element) => elements.add(element));
    }
    changed.clear();
    [...frames.keys()].filter((frame) => !frame.isConnected).forEach(release);
    if (elements.size > 0) repaint([...elements]);
    // Some frameworks remove elements they did not create.
    if (sheet && !sheet.isConnected) restart();
  }

  function onMutations(records: MutationRecord[]): void {
    for (const record of records) {
      if (record.type === 'attributes') {
        const element = record.target as Element;
        // A class or theme can restyle everything inside; an inline style rarely does.
        const deep = record.attributeName !== 'style';
        changed.set(element, deep || changed.get(element) === true);
      } else {
        record.addedNodes.forEach((node) => {
          if (node.nodeType === 1 && !(node as Element).hasAttribute(SHEET)) {
            changed.set(node as Element, true);
          }
        });
        if ([...record.removedNodes].includes(sheet as Node)) changed.set(page.body, false);
      }
    }
    if (changed.size > 0) timer ??= setTimeout(flush, DELAY);
  }

  function remove(): void {
    [...frames.keys()].forEach(release);
    observer?.disconnect();
    observer = null;
    waiting?.disconnect();
    waiting = null;
    clearTimeout(timer);
    timer = undefined;
    changed.clear();
    rules.clear();
    sheet = null;
    // Also removes what an earlier copy of the content script left behind.
    page.querySelectorAll(`style[${SHEET}]`).forEach((style) => {
      style.remove();
    });
    page.querySelectorAll(`[${TONE}]`).forEach((element) => {
      element.removeAttribute(TONE);
    });
  }

  /** Keeps a loading page dark until there is something to color. */
  function veil(): void {
    const style = page.createElement('style');
    style.setAttribute(SHEET, '');
    style.textContent = 'html { background-color: #141414 !important; }';
    page.documentElement.append(style);
    waiting = new MutationObserver(() => {
      if (page.body as HTMLElement | null) restart();
    });
    waiting.observe(page.documentElement, { childList: true });
  }

  function restart(): void {
    remove();
    if (!enabled) return;
    // Before the body exists there is nothing to judge.
    if (!(page.body as HTMLElement | null)) {
      if (!framed && page.readyState === 'loading') veil();
      return;
    }
    sheet = page.createElement('style');
    sheet.setAttribute(SHEET, '');
    page.documentElement.append(sheet);
    repaint(everything());
    observer = new MutationObserver(onMutations);
    observer.observe(page.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'dark', 'data-theme', 'data-color-mode'],
    });
  }

  /** A stylesheet or the system theme can change colors without touching any element. */
  function recolor(): void {
    if (!sheet) return;
    changed.set(page.documentElement, true);
    timer ??= setTimeout(flush, DELAY);
  }

  const onResource = (event: Event) => {
    if ((event.target as Element | null)?.localName === 'link') recolor();
  };
  const scheme = view && 'matchMedia' in view ? view.matchMedia('(prefers-color-scheme: dark)') : null;
  // Load events do not bubble, so they are caught on the way down.
  page.addEventListener('load', onResource, true);
  scheme?.addEventListener('change', recolor);

  // Stylesheets may still be arriving when the page is first colored.
  page.addEventListener('DOMContentLoaded', restart);
  view?.addEventListener('load', restart);

  return {
    set(next) {
      if (next === enabled && (sheet !== null) === next) return;
      enabled = next;
      restart();
    },
    stop() {
      enabled = false;
      page.removeEventListener('DOMContentLoaded', restart);
      // A frame's window outlives its document. Once the frame shows another site it
      // refuses to be touched, and the listener has gone with the old document anyway.
      try {
        view?.removeEventListener('load', restart);
      } catch (error) {
        if (!(error instanceof DOMException)) throw error;
      }
      page.removeEventListener('load', onResource, true);
      scheme?.removeEventListener('change', recolor);
      remove();
    },
  };
}
