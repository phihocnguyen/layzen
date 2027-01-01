// The switch for removing adverts on every website, and the sites left alone.
export const ADBLOCK_KEY = 'adblock';

export interface Adblock {
  enabled: boolean;
  /** Hostnames where nothing is blocked or hidden. */
  excluded: string[];
}

const HOSTNAME = /^[a-z0-9.-]{1,253}$/;

export async function getAdblock(): Promise<Adblock> {
  const value: unknown = (await chrome.storage.local.get(ADBLOCK_KEY))[ADBLOCK_KEY];
  const stored = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  const excluded = Array.isArray(stored.excluded) ? (stored.excluded as unknown[]) : [];
  return {
    enabled: stored.enabled === true,
    excluded: excluded.filter(
      (item): item is string => typeof item === 'string' && HOSTNAME.test(item),
    ),
  };
}

export async function saveAdblock(changes: Partial<Adblock>): Promise<void> {
  await chrome.storage.local.set({ [ADBLOCK_KEY]: { ...(await getAdblock()), ...changes } });
}

/** Whether a site, or a domain above it, has been left alone. */
export function isExcluded({ excluded }: Adblock, hostname: string): boolean {
  const host = hostname.toLowerCase();
  return excluded.some((site) => host === site || host.endsWith(`.${site}`));
}
