// Starts and stops captioning. The audio work happens in an offscreen document,
// because a service worker cannot hold a media stream.
import { sendToBackground, sendToTab, type CaptionEvent } from '../shared/messaging';
import { getCaption, saveCaption, type Language } from '../storage/caption';

const PAGE = 'offscreen.html';

// One change at a time, so that quick clicks and events do not overtake each other.
let queue = Promise.resolve();
function enqueue(task: () => Promise<void>): Promise<void> {
  queue = queue.then(task).catch((error: unknown) => {
    console.error('Layzen could not change captions.', error);
  });
  return queue;
}

async function hasDocument(): Promise<boolean> {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
  });
  return contexts.length > 0;
}

async function showOn(tabId: number): Promise<void> {
  await chrome.scripting.executeScript({ target: { tabId }, files: ['captions.js'] });
}

/** Releases the tab's audio. The status and message say why. */
async function release(message = ''): Promise<void> {
  const { tabId: shownOn } = await getCaption();
  if (shownOn !== null) await sendToTab(shownOn, 'caption/hide', null);
  if (await hasDocument()) await chrome.offscreen.closeDocument();
  await saveCaption({ tabId: null, status: message ? 'error' : 'off', progress: 0, message });
}

async function start(tabId: number, language: Language): Promise<void> {
  await release();
  await saveCaption({ tabId, language, status: 'starting' });
  try {
    await showOn(tabId);
    await chrome.offscreen.createDocument({
      url: PAGE,
      reasons: ['USER_MEDIA'],
      justification: 'Listening to the tab to write captions.',
    });
    const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tabId });
    // Messages from the worker to itself do not arrive, so this reaches only the document.
    const reply = await sendToBackground('offscreen/start', { streamId, language });
    if (!reply.ok) throw new Error(reply.error);
  } catch (error) {
    await release(error instanceof Error ? error.message : String(error));
  }
}

export async function setCaption({
  tabId,
  on,
  language,
}: {
  tabId: number;
  on: boolean;
  language: Language;
}): Promise<null> {
  await enqueue(async () => {
    if (on) await start(tabId, language);
    else {
      await release();
      await saveCaption({ language });
    }
  });
  return null;
}

/** What the offscreen document has to say. */
export async function captionEvent(
  event: CaptionEvent,
  sender: chrome.runtime.MessageSender,
): Promise<null> {
  // Web pages' scripts must not be able to write captions or change the status.
  if (sender.url !== chrome.runtime.getURL(PAGE)) return null;
  await enqueue(async () => {
    const { tabId } = await getCaption();
    if (tabId === null) return;
    if (event.kind === 'status') {
      await saveCaption({ status: event.status, progress: event.progress ?? 0 });
    } else if (event.kind === 'ended') {
      await release(event.message);
    } else {
      await sendToTab(tabId, 'caption/text', { text: event.text, final: event.final });
    }
  });
  return null;
}

export function captionTabClosed(tabId: number): Promise<void> {
  return enqueue(async () => {
    if ((await getCaption()).tabId === tabId) await release();
  });
}

/** A new page lost the captions script. Capture itself carries on. */
export function captionTabLoaded(tabId: number): Promise<void> {
  return enqueue(async () => {
    if ((await getCaption()).tabId !== tabId) return;
    try {
      await showOn(tabId);
    } catch {
      await release('Captions stopped: Layzen has no access to the new page.');
    }
  });
}

/** Capture does not survive the browser or the extension restarting. */
export function resetCaption(): Promise<void> {
  return enqueue(async () => {
    // A fresh install has nothing to reset, and should store nothing.
    const { tabId, status } = await getCaption();
    if (tabId !== null || status !== 'off') await release();
  });
}
