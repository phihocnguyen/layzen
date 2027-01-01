// Runs in every frame while advert removal is on. The background holds the rules
// and inserts the styles; this says when, and looks for adverts no list names.
import { hideFloatingAds } from '../protect/floating';
import { sendToBackground } from '../shared/messaging';
import { ADBLOCK_KEY, getAdblock, isExcluded } from '../storage/adblock';

const page = window as typeof window & { layzenHide?: boolean };

if (!page.layzenHide) {
  page.layzenHide = true;
  let hidden = false;
  let stopFloating: (() => void) | null = null;
  let queue = Promise.resolve();
  const apply = () => {
    queue = queue
      .then(async () => {
        const adblock = await getAdblock();
        const { enabled } = adblock;
        // Floating adverts belong to the page itself, not to its frames.
        if (window === window.top) {
          if (enabled && !isExcluded(adblock, location.hostname)) {
            stopFloating ??= hideFloatingAds();
          } else {
            stopFloating?.();
            stopFloating = null;
          }
        }
        if (enabled === hidden) return;
        hidden = enabled;
        await sendToBackground('adblock/hide', { hidden });
      })
      // The extension was reloaded or removed while the page stayed open.
      .catch(() => undefined);
  };
  chrome.storage.local.onChanged.addListener((changes) => {
    if (ADBLOCK_KEY in changes) apply();
  });
  apply();
}
