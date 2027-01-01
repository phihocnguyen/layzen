// The live chat that belongs beside a stream, on the sites whose markup is known.
export const CHAT_SELECTORS = [
  // YouTube live streams and replays.
  'ytd-live-chat-frame',
  'iframe[src*="youtube.com/live_chat"]',
  // Twitch.
  '[data-a-target="right-column-chat-bar"]',
  '.chat-shell',
];

// Smaller than this, the chat is collapsed or not really there.
const MIN_SIZE = 200;

export function findChat(player: Element, page: Document = document): HTMLElement | null {
  for (const element of page.querySelectorAll<HTMLElement>(CHAT_SELECTORS.join(','))) {
    const { width, height } = element.getBoundingClientRect();
    if (width < MIN_SIZE || height < MIN_SIZE) continue;
    if (!element.contains(player) && !player.contains(element)) return element;
  }
  return null;
}
