// Adverts that no filter list names yet. They are recognised by what they do, not
// by their class names: a box that floats over the page, holding a large picture
// that takes the visitor to another website.
import { siteOf } from './sameSite';

const MIN_WIDTH = 120;
const MIN_HEIGHT = 40;
/** A floating advert leads to few places. More links than this make a list, such
 * as a grid of picture results. */
const MAX_LINKS = 6;
/** A box holding any of these is something the visitor uses. */
const KEEP = 'video, input, textarea, select, nav, [role="navigation"]';

function isAdvertLink(link: HTMLAnchorElement): boolean {
  if (link.protocol !== 'http:' && link.protocol !== 'https:') return false;
  // Adverts sent through the site's own address are still marked as paid.
  if (/\b(sponsored|nofollow)\b/i.test(link.rel)) return true;
  return siteOf(link.hostname) !== siteOf(location.hostname);
}

function hasLargePicture(link: HTMLAnchorElement): boolean {
  return [...link.querySelectorAll('img, picture, canvas')].some((picture) => {
    const { width, height } = picture.getBoundingClientRect();
    return width >= MIN_WIDTH && height >= MIN_HEIGHT;
  });
}

/** The nearest box, from the link outwards, that stays put while the page scrolls. */
function floatingBox(link: Element): HTMLElement | null {
  for (
    let element: Element | null = link;
    element && element !== document.body && element !== document.documentElement;
    element = element.parentElement
  ) {
    const { position } = getComputedStyle(element);
    if (position === 'fixed' || position === 'sticky') return element as HTMLElement;
  }
  return null;
}

/** A header with one sponsor in it is still a header. */
function isMostlyAdverts(box: HTMLElement): boolean {
  if (box.matches(KEEP) || box.querySelector(KEEP)) return false;
  const links = [...box.querySelectorAll<HTMLAnchorElement>('a[href]')].filter(
    // Close buttons are often links that go nowhere.
    (link) => !/^(#|javascript:)/i.test(link.getAttribute('href') ?? ''),
  );
  if (links.length > MAX_LINKS) return false;
  const adverts = links.filter(isAdvertLink).length;
  return adverts > links.length - adverts;
}

/** Every floating advert in the page at this moment. */
export function findFloatingAds(): HTMLElement[] {
  const boxes = new Set<HTMLElement>();
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
    if (!isAdvertLink(link) || !hasLargePicture(link)) continue;
    const box = floatingBox(link);
    if (box && isMostlyAdverts(box)) boxes.add(box);
  }
  return [...boxes];
}

/** Hides floating adverts as they appear. Returns a function that brings them back. */
export function hideFloatingAds(): () => void {
  const hidden = new Map<HTMLElement, [string, string]>();
  let timer: number | undefined;

  function sweep(): void {
    timer = undefined;
    // A list that was still filling up when it was hidden comes back.
    for (const [box, [value, priority]] of hidden) {
      if (isMostlyAdverts(box)) continue;
      box.style.setProperty('display', value, priority);
      hidden.delete(box);
    }
    for (const box of findFloatingAds()) {
      if (!hidden.has(box)) {
        hidden.set(box, [
          box.style.getPropertyValue('display'),
          box.style.getPropertyPriority('display'),
        ]);
      }
      box.style.setProperty('display', 'none', 'important');
    }
  }
  // A busy page changes constantly, so look at most twice a second.
  function schedule(): void {
    timer ??= window.setTimeout(sweep, 500);
  }

  const observer = new MutationObserver(schedule);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  // Pictures have no size until they arrive.
  document.addEventListener('load', schedule, true);
  schedule();

  return () => {
    observer.disconnect();
    document.removeEventListener('load', schedule, true);
    window.clearTimeout(timer);
    for (const [box, [value, priority]] of hidden) box.style.setProperty('display', value, priority);
    hidden.clear();
  };
}
