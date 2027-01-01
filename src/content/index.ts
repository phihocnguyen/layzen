import { createListener } from '../shared/messaging';

declare global {
  var layzenDispose: (() => void) | undefined;
}

// This file is injected again on every connect, so drop the previous copy's listener first.
try {
  globalThis.layzenDispose?.();
} catch {
  // A copy left over from before an extension reload can no longer reach the Chrome APIs.
}

const onPing = createListener('content/ping', () => ({ hostname: location.hostname }));
chrome.runtime.onMessage.addListener(onPing);

globalThis.layzenDispose = () => {
  chrome.runtime.onMessage.removeListener(onPing);
};
