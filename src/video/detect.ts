// Finds the element that is most likely the page's main video player.

// Smaller than this is a thumbnail, preview or advert.
const MIN_WIDTH = 200;
const MIN_HEIGHT = 112;

export interface Player {
  element: Element;
  score: number;
}

/** The part of the element inside the window, or null if it is too small or not shown. */
function visibleArea(element: Element): number | null {
  const { width, height, top, left, bottom, right } = element.getBoundingClientRect();
  if (width < MIN_WIDTH || height < MIN_HEIGHT) return null;
  const style = getComputedStyle(element);
  if (style.visibility === 'hidden' || style.display === 'none' || style.opacity === '0') {
    return null;
  }
  const visibleWidth = Math.max(0, Math.min(right, window.innerWidth) - Math.max(left, 0));
  const visibleHeight = Math.max(0, Math.min(bottom, window.innerHeight) - Math.max(top, 0));
  return visibleWidth * visibleHeight;
}

function videoScore(video: HTMLVideoElement): number {
  let score = 0;
  if (!video.paused && !video.ended) score += 30;
  if (video.controls) score += 10;
  if (video.duration > 60) score += 15;
  // Silent looping autoplay is how decorative background videos behave.
  if (video.autoplay && video.muted && video.loop) score -= 40;
  return score;
}

/** Null if the element is not a usable player. Higher scores are more likely. */
export function scorePlayer(element: Element): number | null {
  const area = visibleArea(element);
  if (area === null) return null;

  const { width, height } = element.getBoundingClientRect();
  const ratio = width / height;
  const coverage = (area / (window.innerWidth * window.innerHeight || 1)) * 100;
  const shape = ratio > 1.2 && ratio < 2.5 ? 10 : 0;
  const media = element instanceof HTMLVideoElement ? videoScore(element) : 0;
  return coverage + shape + media;
}

export function findCandidates(page: Document): Element[] {
  return [...page.querySelectorAll('video')];
}

export function detectPlayer(page: Document = document): Player | null {
  let best: Player | null = null;
  for (const element of findCandidates(page)) {
    const score = scorePlayer(element);
    if (score !== null && (!best || score > best.score)) best = { element, score };
  }
  return best;
}
