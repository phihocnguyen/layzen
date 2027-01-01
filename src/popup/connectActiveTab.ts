import type { Template } from '../shared/types';
import { sendToBackground, sendToTab, type PageState, type Result } from '../shared/messaging';

export type Connection = PageState & { tabId: number };

export async function connectActiveTab(): Promise<Result<Connection>> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return { ok: false, error: 'No active tab found.' };

  const result = await sendToBackground('page/connect', { tabId: tab.id });
  return result.ok ? { ok: true, data: { ...result.data, tabId: tab.id } } : result;
}

/** The number of elements affected, or null if the template could not be applied. */
export async function applyTemplate(tabId: number, template: Template): Promise<number | null> {
  const result = await sendToTab(tabId, 'template/apply', { rules: template.rules });
  return result.ok ? result.data.matched : null;
}

export function setEditing(tabId: number, active: boolean): Promise<Result<PageState>> {
  return sendToTab(tabId, 'editor/set', { active });
}

export function setCinema(tabId: number, active: boolean): Promise<Result<PageState>> {
  return sendToTab(tabId, 'cinema/set', { active });
}

export function removeBanners(tabId: number): Promise<Result<null>> {
  return sendToTab(tabId, 'zap/start', null);
}
