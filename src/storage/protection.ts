// Which sites the user has turned protection on for.
export const PROTECT_PREFIX = 'protect:';

export interface Protection {
  enabled: boolean;
  /** Other sites this one may open or send the user to. */
  allowed: string[];
}

const keyFor = (hostname: string) => `${PROTECT_PREFIX}${hostname.toLowerCase()}`;

const HOSTNAME = /^[a-z0-9.-]{1,253}$/;

function toProtection(value: unknown): Protection {
  const stored = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  const allowed = Array.isArray(stored.allowed) ? (stored.allowed as unknown[]) : [];
  return {
    enabled: stored.enabled === true,
    allowed: allowed.filter(
      (item): item is string => typeof item === 'string' && HOSTNAME.test(item),
    ),
  };
}

export async function getProtection(hostname: string): Promise<Protection> {
  const key = keyFor(hostname);
  return toProtection((await chrome.storage.local.get(key))[key]);
}

export async function saveProtection(
  hostname: string,
  changes: Partial<Protection>,
): Promise<void> {
  const protection = { ...(await getProtection(hostname)), ...changes };
  await chrome.storage.local.set({ [keyFor(hostname)]: protection });
}

export async function deleteProtection(hostname: string): Promise<void> {
  await chrome.storage.local.remove(keyFor(hostname));
}

export async function listProtection(): Promise<(Protection & { hostname: string })[]> {
  const stored: Record<string, unknown> = await chrome.storage.local.get(null);
  return Object.entries(stored)
    .filter(([key]) => key.startsWith(PROTECT_PREFIX))
    .map(([key, value]) => ({ hostname: key.slice(PROTECT_PREFIX.length), ...toProtection(value) }))
    .sort((a, b) => a.hostname.localeCompare(b.hostname));
}
