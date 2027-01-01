/** Puts the pop-up guard into the page of the content script that asked for it. */
export async function injectGuard(
  _payload: null,
  sender: chrome.runtime.MessageSender,
): Promise<null> {
  if (sender.tab?.id === undefined) throw new Error('Only a page can ask for the guard.');
  await chrome.scripting.executeScript({
    target: { tabId: sender.tab.id },
    files: ['guard.js'],
    world: 'MAIN',
  });
  return null;
}
