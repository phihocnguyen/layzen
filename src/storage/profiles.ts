import type { SiteProfile } from '../shared/types';
import { isSiteProfile } from './validate';

// One key per site, so saving one profile can never overwrite another.
export const PROFILE_PREFIX = 'profile:';

const keyFor = (hostname: string) => `${PROFILE_PREFIX}${hostname.toLowerCase()}`;

export async function getProfile(hostname: string): Promise<SiteProfile | null> {
  const key = keyFor(hostname);
  const stored = (await chrome.storage.local.get(key))[key];
  return isSiteProfile(stored) ? stored : null;
}

export async function listProfiles(): Promise<SiteProfile[]> {
  const stored: Record<string, unknown> = await chrome.storage.local.get(null);
  return Object.entries(stored)
    .filter(([key]) => key.startsWith(PROFILE_PREFIX))
    .map(([, value]) => value)
    .filter(isSiteProfile)
    .sort((a, b) => a.hostname.localeCompare(b.hostname));
}

export async function saveProfile(profile: SiteProfile): Promise<void> {
  if (!isSiteProfile(profile)) throw new Error('Invalid site profile.');
  const hostname = profile.hostname.toLowerCase();
  await chrome.storage.local.set({ [keyFor(hostname)]: { ...profile, hostname } });
}

export async function deleteProfile(hostname: string): Promise<void> {
  await chrome.storage.local.remove(keyFor(hostname));
}
