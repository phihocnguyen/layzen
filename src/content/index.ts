import { createStyleEngine } from '../customization/styleEngine';
import { createSession } from '../editor/session';
import { createListener, type PageState } from '../shared/messaging';
import { PROFILE_PREFIX } from '../storage/profiles';
import { forgetManualPick, startManualPick, stopVideo, videoState } from './video';
import { lazyEditor } from './lazyEditor';
import { enterCinema, exitCinema, isCinemaActive } from './cinema';
import { persistLayout } from './persistLayout';
import { watchProtection } from './protect';
import { watchDarkMode } from './darkMode';
import { startBannerRemoval, stopBannerRemoval } from './zap';

declare global {
  var layzenDispose: (() => void) | undefined;
}

// A newer injection replaces whatever an earlier copy left behind.
try {
  globalThis.layzenDispose?.();
} catch {
  // A copy left over from before an extension reload can no longer reach the Chrome APIs.
}

const session = createSession(createStyleEngine());
const editor = lazyEditor(session);
// Pages without a hostname, such as local files, have nothing to save the layout under.
const layout = location.hostname
  ? persistLayout(session, location.hostname, editor.isOpen)
  : null;
const sync = async (forEditing?: boolean): Promise<void> => {
  await layout?.sync(forEditing);
};
const pageState = (): PageState => ({
  hostname: location.hostname,
  editing: editor.isOpen(),
  cinema: isCinemaActive(),
});

async function setCinema(active: boolean): Promise<PageState> {
  if (active) {
    editor.close();
    stopVideo();
    await enterCinema();
  } else {
    exitCinema();
  }
  return pageState();
}

const listeners = [
  createListener('zap/start', async () => {
    editor.close();
    stopVideo();
    await sync(true);
    startBannerRemoval(session);
    return null;
  }),
  createListener('content/ping', async () => {
    await sync();
    return pageState();
  }),
  createListener('editor/set', async ({ active }) => {
    if (active) {
      exitCinema();
      await sync(true);
      await editor.open();
    } else {
      editor.close();
    }
    return pageState();
  }),
  createListener('template/apply', async ({ rules }) => {
    await sync(true);
    session.merge(rules);
    const matched = rules.reduce(
      (total, rule) => total + document.querySelectorAll(rule.selector).length,
      0,
    );
    return { ...pageState(), matched };
  }),
  createListener('video/detect', videoState),
  createListener('cinema/set', ({ active }) => setCinema(active)),
  createListener('cinema/toggle', () => setCinema(!isCinemaActive())),
  createListener('video/forget', forgetManualPick),
  createListener('video/pick', () => {
    // Two pickers would fight over the same clicks.
    editor.close();
    return startManualPick();
  }),
];
listeners.forEach((listener) => {
  chrome.runtime.onMessage.addListener(listener);
});

// Follows changes made in the dashboard or in another tab.
const onStorageChanged = (changes: Record<string, unknown>) => {
  if (Object.keys(changes).some((key) => key.startsWith(PROFILE_PREFIX))) void sync();
};
chrome.storage.local.onChanged.addListener(onStorageChanged);

const stopProtection = location.hostname ? watchProtection(location.hostname) : null;
const stopDarkMode = location.hostname ? watchDarkMode(location.hostname) : null;

globalThis.layzenDispose = () => {
  stopProtection?.();
  stopDarkMode?.();
  chrome.storage.local.onChanged.removeListener(onStorageChanged);
  layout?.stop();
  editor.dispose();
  stopVideo();
  stopBannerRemoval();
  exitCinema();
  listeners.forEach((listener) => {
    chrome.runtime.onMessage.removeListener(listener);
  });
};

void sync();
