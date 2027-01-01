// Which sites the user has turned dark mode on for.
export const DARK_PREFIX = 'dark:';

export interface DarkSite {
  enabled: boolean;
}

const keyFor = (hostname: string) => `${DARK_PREFIX}${hostname.toLowerCase()}`;

function toDarkSite(value: unknown): DarkSite {
  return {
    enabled:
      typeof value === 'object' && value !== null && 'enabled' in value && value.enabled === true,
  };
}

export async function getDarkSite(hostname: string): Promise<DarkSite> {
  const key = keyFor(hostname);
  return toDarkSite((await chrome.storage.local.get(key))[key]);
}

export async function saveDarkSite(hostname: string, enabled: boolean): Promise<void> {
  await chrome.storage.local.set({ [keyFor(hostname)]: { enabled } });
}

export async function listDarkSites(): Promise<(DarkSite & { hostname: string })[]> {
  const stored: Record<string, unknown> = await chrome.storage.local.get(null);
  return Object.entries(stored)
    .filter(([key]) => key.startsWith(DARK_PREFIX))
    .map(([key, value]) => ({ hostname: key.slice(DARK_PREFIX.length), ...toDarkSite(value) }));
}
