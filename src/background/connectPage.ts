import { sendToTab, type Reply } from '../shared/messaging';

export const UNSUPPORTED_PAGE = "Layzen can't run on this page.";

/** Makes sure the content script is running in a tab, and returns its state. */
export async function ensureContentScript(tabId: number): Promise<Reply<'content/ping'>> {
  // Injecting again would replace the running copy and close its editor.
  const running = await sendToTab(tabId, 'content/ping', null);
  if (running.ok) return running.data;

  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
  } catch {
    // Chrome refuses internal pages, the Web Store and pages without an activeTab grant.
    throw new Error(UNSUPPORTED_PAGE);
  }

  const reply = await sendToTab(tabId, 'content/ping', null);
  if (!reply.ok) throw new Error(reply.error);
  return reply.data;
}

export async function connectPage(
  { tabId }: { tabId: number },
  sender: chrome.runtime.MessageSender,
): Promise<Reply<'page/connect'>> {
  // Only Layzen's own pages may choose a tab; content scripts run alongside untrusted sites.
  if (!sender.url?.startsWith(chrome.runtime.getURL(''))) {
    throw new Error('Only extension pages can connect to a tab.');
  }
  return ensureContentScript(tabId);
}
