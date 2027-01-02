// Starts and stops captioning. The audio work happens in an offscreen document,
// because a service worker cannot hold a media stream.
import { sendToBackground, sendToTab, type CaptionEvent } from '../shared/messaging';
import { getCaption, saveCaption } from '../storage/caption';
import { showSubtitles } from './youtube';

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
  await saveCaption({ tabId: null, status: message ? 'error' : 'off', progress: 0, message, source: 'speech' });
}

async function openDocument(reason: 'USER_MEDIA' | 'WORKERS', justification: string): Promise<void> {
  await chrome.offscreen.createDocument({ url: PAGE, reasons: [reason], justification });
}

async function start(tabId: number): Promise<void> {
  await release();
  await saveCaption({ tabId, status: 'starting' });
  try {
    await showOn(tabId);
    if (await showSubtitles(tabId)) {
      await openDocument('WORKERS', 'Translating subtitles and words.');
      await saveCaption({ status: 'listening', source: 'youtube' });
      return;
    }
    await openDocument('USER_MEDIA', 'Listening to the tab to write captions.');
    const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tabId });
    // Messages from the worker to itself do not arrive, so this reaches only the document.
    const reply = await sendToBackground('offscreen/start', { streamId });
    if (!reply.ok) throw new Error(reply.error);
  } catch (error) {
    await release(error instanceof Error ? error.message : String(error));
  }
}

/** The page moved to another video, whose subtitles are different. */
export async function captionMoved(_: null, sender: chrome.runtime.MessageSender): Promise<null> {
  const tabId = sender.tab?.id;
  await enqueue(async () => {
    if (tabId !== undefined && (await getCaption()).tabId === tabId) await start(tabId);
  });
  return null;
}

export async function setCaption({ tabId, on }: { tabId: number; on: boolean }): Promise<null> {
  await enqueue(() => (on ? start(tabId) : release()));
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
    } else if (event.kind === 'translation') {
      await sendToTab(tabId, 'caption/translation', {
        text: event.text,
        final: event.final,
      });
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
    const caption = await getCaption();
    if (caption.tabId !== tabId) return;
    if (caption.source === 'youtube') return start(tabId);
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
