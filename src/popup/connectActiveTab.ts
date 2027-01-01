import type { Template } from '../shared/types';
import { sendToBackground, sendToTab, type PageState, type Result, type VideoState } from '../shared/messaging';

export type Connection = PageState & { tabId: number };

export async function connectActiveTab(): Promise<Result<Connection>> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return { ok: false, error: 'No active tab found.' };

  const result = await sendToBackground('page/connect', { tabId: tab.id });
  return result.ok ? { ok: true, data: { ...result.data, tabId: tab.id } } : result;
}

export async function applyTemplate(tabId: number, template: Template): Promise<boolean> {
  return (await sendToTab(tabId, 'template/apply', { rules: template.rules })).ok;
}

export async function detectVideo(tabId: number): Promise<VideoState | null> {
  const result = await sendToTab(tabId, 'video/detect', null);
  return result.ok ? result.data : null;
}

export function setEditing(tabId: number, active: boolean): Promise<Result<PageState>> {
  return sendToTab(tabId, 'editor/set', { active });
}
