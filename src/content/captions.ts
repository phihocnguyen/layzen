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
import { follow } from '../youtube/follow';
import { getSubtitles } from '../youtube/transcript';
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
// Reloading or updating the extension leaves this copy in the page, cut off from
// it. It takes itself away when it next looks for the video.
const video = async () => {
  if (!chrome.runtime.id) {
    globalThis.layzenCaptionsDispose?.();
    return null;
  }
  return (await findPlayer())?.element ?? null;
};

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

let unfollow: (() => void) | null = null;

function remove(): null {
  unfollow?.();
  unfollow = null;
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
  createListener('caption/subtitles', async ({ videoId }) => {
    const subtitles = await getSubtitles(videoId);
    unfollow?.();
    unfollow = null;
    if (!subtitles) return false;
    unfollow = follow(
      subtitles,
      overlay(),
      async (text) => {
        const reply = await sendToBackground('caption/translate', { text });
        return reply.ok ? reply.data : '';
      },
      () => void sendToBackground('caption/moved', null),
    );
    return true;
  }),
  createListener('caption/hide', remove),
];
listeners.forEach((listener) => {
  chrome.runtime.onMessage.addListener(listener);
});

globalThis.layzenCaptionsDispose = () => {
  remove();
  try {
    chrome.storage.onChanged.removeListener(onStored);
    listeners.forEach((listener) => {
      chrome.runtime.onMessage.removeListener(listener);
    });
  } catch {
    // Cut off from the extension, there is nothing left to stop listening to.
  }
};
