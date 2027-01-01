import { hidden } from '../customization/operations';
import { generateSelector } from '../customization/selector';
import type { createSession } from '../editor/session';
import { startZapper } from '../protect/zapper';

let stop: (() => void) | null = null;

/** Banners clicked away become hidden elements in the site's saved layout. */
export function startBannerRemoval(session: ReturnType<typeof createSession>): void {
  stop = startZapper({
    onRemove: (element) => {
      const selector = generateSelector(element);
      if (selector) session.merge([{ selector, declarations: hidden() }]);
    },
    onUndo: session.undo,
  });
}

export function stopBannerRemoval(): void {
  stop?.();
  stop = null;
}
