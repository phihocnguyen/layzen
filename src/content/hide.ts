// Runs in every frame while advert removal is on. The background holds the rules
// and inserts the styles; this only says when.
import { sendToBackground } from '../shared/messaging';
import { ADBLOCK_KEY, getAdblock } from '../storage/adblock';

const page = window as typeof window & { layzenHide?: boolean };

if (!page.layzenHide) {
  page.layzenHide = true;
  let hidden = false;
  let queue = Promise.resolve();
  const apply = () => {
    queue = queue
      .then(async () => {
        const { enabled } = await getAdblock();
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
