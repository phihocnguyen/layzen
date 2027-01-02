// A YouTube video's own subtitles are exact and in step, and so better than
// listening to it.
import { sendToBackground, sendToTab } from '../shared/messaging';
import { videoId } from '../youtube/videoId';

/** Has the captions script show the video's subtitles. Says whether it had any. */
export async function showSubtitles(tabId: number): Promise<boolean> {
  try {
    const id = videoId((await chrome.tabs.get(tabId)).url ?? '');
    if (!id) return false;
    const reply = await sendToTab(tabId, 'caption/subtitles', { videoId: id });
    return reply.ok && reply.data;
  } catch {
    // Listening to the video remains.
    return false;
  }
}

export async function translateLine({ text }: { text: string }): Promise<string> {
  const reply = await sendToBackground('offscreen/translate', { text });
  return reply.ok ? reply.data : '';
}
