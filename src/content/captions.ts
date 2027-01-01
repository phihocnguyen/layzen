// Injected into the captioned tab: shows what the background sends.
import { createCaptions, type Captions } from '../caption/overlay';
import { createListener } from '../shared/messaging';
import { findPlayer } from './video';

declare global {
  var layzenCaptionsDispose: (() => void) | undefined;
}

// A newer injection replaces an earlier copy.
try {
  globalThis.layzenCaptionsDispose?.();
} catch {
  // A copy from before an extension reload can no longer reach the Chrome APIs.
}

let captions: Captions | null = null;
const video = async () => (await findPlayer())?.element ?? null;

function remove(): null {
  captions?.dispose();
  captions = null;
  return null;
}

const listeners = [
  createListener('caption/text', ({ text, final }) => {
    captions ??= createCaptions(video);
    captions.show(text, final);
    return null;
  }),
  createListener('caption/hide', remove),
];
listeners.forEach((listener) => {
  chrome.runtime.onMessage.addListener(listener);
});

globalThis.layzenCaptionsDispose = () => {
  remove();
  listeners.forEach((listener) => {
    chrome.runtime.onMessage.removeListener(listener);
  });
};
