// Finds invisible layers that steal clicks: over most of the window or over a
// video. Layers the user can see are left alone, so dialogs, sign-in walls and
// paywalls stay exactly as the site made them.

const ATTRIBUTE = 'data-layzen-blocked';
const CONTENT = 'img, picture, video, iframe, canvas, svg, input, button, select, textarea, object';
const PLAYERS = '.html5-video-player, .video-js, .jwplayer, .plyr, .dplayer, .artplayer, .xgplayer';

function transparent(color: string): boolean {
  if (color === '' || color === 'transparent') return true;
  const alpha = /rgba\([^)]*,\s*([\d.]+)\s*\)/.exec(color)?.[1];
  return alpha !== undefined && Number(alpha) < 0.05;
}

function looksEmpty(element: Element, style: CSSStyleDeclaration): boolean {
  if (style.opacity !== '' && Number(style.opacity) < 0.05) return true;
  return (
    !element.matches(CONTENT) &&
    !element.querySelector(CONTENT) &&
    !element.textContent.trim() &&
    transparent(style.backgroundColor) &&
    (style.backgroundImage === '' || style.backgroundImage === 'none')
  );
}

function leavesSite(element: Element): boolean {
  const link = element.closest('a[href]');
  return link instanceof HTMLAnchorElement && link.host !== location.host;
}

function covers(box: DOMRect, target: DOMRect, share: number): boolean {
  const width = Math.min(box.right, target.right) - Math.max(box.left, target.left);
  const height = Math.min(box.bottom, target.bottom) - Math.max(box.top, target.top);
  return width >= target.width * share && height >= target.height * share;
}

export function isClickTrap(element: Element, videos: Element[]): boolean {
  if (element === document.body || element === document.documentElement) return false;
  if (element.tagName.startsWith('LAYZEN-') || element.matches('video')) return false;
  // Players use clear layers of their own for pausing; only a link away is suspect there.
  if (element.closest(PLAYERS) && !leavesSite(element)) return false;
  if (videos.some((video) => element.contains(video))) return false;

  const style = getComputedStyle(element);
  const floating = style.position === 'fixed' || style.position === 'absolute';
  if (!floating && !(element.matches('a') && leavesSite(element))) return false;

  const box = element.getBoundingClientRect();
  const view = new DOMRect(0, 0, window.innerWidth, window.innerHeight);
  const large = covers(box, view, 0.6);
  const overVideo = videos.some((video) => {
    const target = video.getBoundingClientRect();
    return target.width >= 200 && covers(box, target, 0.8);
  });
  return (large || overVideo) && looksEmpty(element, style);
}

export interface OverlayGuard {
  stop: () => void;
}

/** Blocks click traps now and as the page adds more, until stopped. */
export function guardOverlays(): OverlayGuard {
  const style = document.createElement('style');
  style.textContent = `[${ATTRIBUTE}]:not(#layzen-none) { display: none !important; }`;
  document.documentElement.append(style);

  /** Only what is on top at a few points needs checking, which stays cheap. */
  function sweep(): void {
    const videos = [...document.querySelectorAll('video, iframe[allowfullscreen]')];
    const points: [number, number][] = [
      [0.5, 0.5],
      [0.15, 0.15],
      [0.85, 0.85],
    ].map(([x = 0, y = 0]) => [window.innerWidth * x, window.innerHeight * y]);
    for (const video of videos) {
      const { left, top, width, height } = video.getBoundingClientRect();
      points.push([left + width / 2, top + height / 2]);
    }
    for (const [x, y] of points) {
      for (const element of document.elementsFromPoint(x, y)) {
        if (!isClickTrap(element, videos)) break;
        element.setAttribute(ATTRIBUTE, '');
      }
    }
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    timer ??= setTimeout(() => {
      timer = undefined;
      sweep();
    }, 300);
  };
  const observer = new MutationObserver(schedule);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('load', schedule);
  // A trap added without changing the page's structure is caught at the next press.
  window.addEventListener('pointerdown', sweep, true);
  schedule();

  return {
    stop() {
      clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener('load', schedule);
      window.removeEventListener('pointerdown', sweep, true);
      style.remove();
      document.querySelectorAll(`[${ATTRIBUTE}]`).forEach((element) => {
        element.removeAttribute(ATTRIBUTE);
      });
    },
  };
}
