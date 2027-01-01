// The player the user picked for a site, as a CSS selector.
const keyFor = (hostname: string) => `video:${hostname.toLowerCase()}`;

export async function getVideoChoice(hostname: string): Promise<string | null> {
  const key = keyFor(hostname);
  const stored = (await chrome.storage.local.get(key))[key];
  return typeof stored === 'string' && stored.length <= 1000 ? stored : null;
}

export async function saveVideoChoice(hostname: string, selector: string): Promise<void> {
  await chrome.storage.local.set({ [keyFor(hostname)]: selector });
}

export async function forgetVideoChoice(hostname: string): Promise<void> {
  await chrome.storage.local.remove(keyFor(hostname));
}
