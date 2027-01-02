// Injected into the captioned tab: shows what the background sends.
import { createCaptions, type Captions } from '../caption/overlay';
import { showSettingsButton } from '../caption/settingsButton';
import type { Vocabulary } from '../caption/vocabulary';
import { createListener, sendToBackground } from '../shared/messaging';
import {
  CAPTION_STYLE_KEY,
  DEFAULT_STYLE,
  getCaptionStyle,
  readCaptionStyle,
} from '../storage/captionStyle';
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

// The look chosen in the subtitle settings, followed while it changes.
let style = DEFAULT_STYLE;
function restyle(next: typeof style): void {
  style = next;
  captions?.restyle(style);
}
void getCaptionStyle().then(restyle);
const onStored = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
  const change = changes[CAPTION_STYLE_KEY];
  if (area === 'local' && change) restyle(readCaptionStyle(change.newValue));
};
chrome.storage.onChanged.addListener(onStored);

// This script is put into the page when captions start there.
let removeButton: (() => void) | null = showSettingsButton(video);

function remove(): null {
  removeButton?.();
  removeButton = null;
  captions?.dispose();
  captions = null;
  return null;
}

const vocabulary: Vocabulary = {
  sets: async (word) => {
    const reply = await sendToBackground('vocabulary/sets', { word });
    return reply.ok ? reply.data : [];
  },
  add: async (id, name, word) => {
    const reply = await sendToBackground('vocabulary/add', { id, name, word });
    return reply.ok ? reply.data : null;
  },
};

function overlay(): Captions {
  if (!captions) {
    captions = createCaptions(video, async (word) => {
      const reply = await sendToBackground('dictionary/lookup', { word });
      return reply.ok ? reply.data : { kind: 'none' };
    }, vocabulary);
    captions.restyle(style);
  }
  return captions;
}

const listeners = [
  createListener('caption/text', ({ text, final }) => {
    overlay().show(text, final);
    return null;
  }),
  createListener('caption/translation', ({ text, final }) => {
    overlay().translate(text, final);
    return null;
  }),
  createListener('caption/hide', remove),
];
listeners.forEach((listener) => {
  chrome.runtime.onMessage.addListener(listener);
});

globalThis.layzenCaptionsDispose = () => {
  remove();
  chrome.storage.onChanged.removeListener(onStored);
  listeners.forEach((listener) => {
    chrome.runtime.onMessage.removeListener(listener);
  });
};
