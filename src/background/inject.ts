// Puts a further script into the page of the content script that asked for it.
async function inject(
  file: string,
  world: 'ISOLATED' | 'MAIN',
  sender: chrome.runtime.MessageSender,
): Promise<null> {
  if (sender.tab?.id === undefined) throw new Error('Only a page can ask for this.');
  await chrome.scripting.executeScript({ target: { tabId: sender.tab.id }, files: [file], world });
  return null;
}

/** The pop-up guard, which has to run in the page's own world. */
export const injectGuard = (_payload: null, sender: chrome.runtime.MessageSender) =>
  inject('guard.js', 'MAIN', sender);

export const injectEditor = (_payload: null, sender: chrome.runtime.MessageSender) =>
  inject('editor.js', 'ISOLATED', sender);
