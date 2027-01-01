import { sendToTab } from '../shared/messaging';
import { ensureContentScript } from './connectPage';

export const TOGGLE_CINEMA = 'toggle-cinema';

/** Using a shortcut grants activeTab, just like clicking the icon. */
export async function handleCommand(command: string, tab?: chrome.tabs.Tab): Promise<void> {
  if (command !== TOGGLE_CINEMA || tab?.id === undefined) return;
  try {
    await ensureContentScript(tab.id);
    await sendToTab(tab.id, 'cinema/toggle', null);
  } catch {
    // Pages Chrome protects cannot be changed, and there is nowhere to say so.
  }
}
