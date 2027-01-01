import { sendToBackground, type Reply, type Result } from '../shared/messaging';

export async function connectActiveTab(): Promise<Result<Reply<'page/connect'>>> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return { ok: false, error: 'No active tab found.' };
  return sendToBackground('page/connect', { tabId: tab.id });
}
