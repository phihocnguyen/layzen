// Finds the element that is most likely the page's main video player.

import { CHAT_SELECTORS } from '../cinema/chat';

// Common players draw their controls in a wrapper, which is what should be shown.
const PLAYER_WRAPPERS =
  '.html5-video-player, .video-js, .jwplayer, .plyr, .dplayer, .artplayer, .xgplayer';

// Smaller than this is a thumbnail, preview or advert.
const MIN_WIDTH = 200;
const MIN_HEIGHT = 112;

// Embedded players. A cross-origin frame cannot be inspected, so its address has to do.
const PLAYER_HOSTS =
  /(^|\.)(youtube|youtube-nocookie|vimeo|dailymotion|twitch|streamable|wistia|bilibili|jwplayer|brightcove)\.(com|net|tv)$/;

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

export function playerHost(frame: HTMLIFrameElement): string | null {
  try {
    const { hostname } = new URL(frame.src, frame.baseURI);
    return PLAYER_HOSTS.test(hostname) ? hostname : null;
  } catch {
    return null;
  }
}

function hasOwnVideo(frame: HTMLIFrameElement): boolean {
  // Null for frames from other origins.
  return !!frame.contentDocument?.querySelector('video');
}

/** Chats come from the same hosts as players and must not be taken for one. */
function isChatFrame(frame: HTMLIFrameElement): boolean {
  // Some chats, such as YouTube's, set their address from script, so the wrapper is checked too.
  return (
    /\/[a-z_]*chat\b/i.test(frame.getAttribute('src') ?? '') ||
    !!frame.closest(CHAT_SELECTORS.join(','))
  );
}

function isPlayerFrame(frame: HTMLIFrameElement): boolean {
  if (isChatFrame(frame)) return false;
  return !!playerHost(frame) || frame.allowFullscreen || hasOwnVideo(frame);
}

function mediaScore(element: Element): number {
  if (element instanceof HTMLVideoElement) return videoScore(element);
  if (!(element instanceof HTMLIFrameElement)) {
    const video = element.querySelector('video');
    return video ? videoScore(video) : 0;
  }
  return playerHost(element) || hasOwnVideo(element) ? 20 : 0;
}

/** Null if the element is not a usable player. Higher scores are more likely. */
export function scorePlayer(element: Element): number | null {
  const area = visibleArea(element);
  if (area === null) return null;

  const { width, height } = element.getBoundingClientRect();
  const ratio = width / height;
  const coverage = (area / (window.innerWidth * window.innerHeight || 1)) * 100;
  const shape = ratio > 1.2 && ratio < 2.5 ? 10 : 0;
  return coverage + shape + mediaScore(element);
}

/** Videos and player frames, including those inside open shadow roots. */
export function findCandidates(root: Document | ShadowRoot): Element[] {
  const found: Element[] = [];
  for (const element of root.querySelectorAll('*')) {
    if (element instanceof HTMLVideoElement) {
      found.push(element.closest(PLAYER_WRAPPERS) ?? element);
    }
    else if (element instanceof HTMLIFrameElement && isPlayerFrame(element)) found.push(element);
    if (element.shadowRoot) found.push(...findCandidates(element.shadowRoot));
  }
  return found;
}

export function detectPlayer(page: Document = document): Player | null {
  let best: Player | null = null;
  for (const element of findCandidates(page)) {
    const score = scorePlayer(element);
    if (score !== null && (!best || score > best.score)) best = { element, score };
  }
  return best;
}

/**
 * Resolves with the main player, waiting a while for one that the page adds
 * late. Resolves with null if none appears in time.
 */
export function waitForPlayer(timeoutMs: number, page: Document = document): Promise<Player | null> {
  const present = detectPlayer(page);
  if (present) return Promise.resolve(present);

  return new Promise((resolve) => {
    let scheduled = false;
    const finish = (player: Player | null) => {
      observer.disconnect();
      clearTimeout(timer);
      resolve(player);
    };
    // Busy pages change constantly, so changes are checked in batches.
    const observer = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      setTimeout(() => {
        scheduled = false;
        const player = detectPlayer(page);
        if (player) finish(player);
      }, 100);
    });
    const timer = setTimeout(() => {
      finish(detectPlayer(page));
    }, timeoutMs);
    observer.observe(page.documentElement, { childList: true, subtree: true, attributes: true });
  });
}
