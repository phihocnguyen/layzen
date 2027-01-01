// How Cinema Mode behaves on each site.

export const CINEMA_PREFIX = 'cinema:';

export interface CinemaSettings {
  autoStart: boolean;
}

const keyFor = (hostname: string) => `${CINEMA_PREFIX}${hostname.toLowerCase()}`;

/** Stored values are checked field by field; anything unexpected falls back. */
function toSettings(value: unknown): CinemaSettings {
  const stored = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  return { autoStart: stored.autoStart === true };
}

export async function getCinemaSettings(hostname: string): Promise<CinemaSettings> {
  const key = keyFor(hostname);
  return toSettings((await chrome.storage.local.get(key))[key]);
}

export async function saveCinemaSettings(
  hostname: string,
  changes: Partial<CinemaSettings>,
): Promise<void> {
  const settings = { ...(await getCinemaSettings(hostname)), ...changes };
  await chrome.storage.local.set({ [keyFor(hostname)]: settings });
}

export async function listAutoStartSites(): Promise<string[]> {
  const stored: Record<string, unknown> = await chrome.storage.local.get(null);
  return Object.entries(stored)
    .filter(([key, value]) => key.startsWith(CINEMA_PREFIX) && toSettings(value).autoStart)
    .map(([key]) => key.slice(CINEMA_PREFIX.length));
}
