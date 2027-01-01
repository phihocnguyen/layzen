import { originFor } from '../shared/origins';
import { listAutoStartSites } from '../storage/cinemaSettings';
import { listProtection } from '../storage/protection';
import { listProfiles } from '../storage/profiles';

const SCRIPT_ID = 'layzen-layouts';

async function isAllowed(origin: string): Promise<boolean> {
  try {
    return await chrome.permissions.contains({ origins: [origin] });
  } catch {
    // Some hostnames cannot be written as a match pattern.
    return false;
  }
}

/** Sites with something to do on load, and that the user has allowed Layzen to access. */
async function automaticOrigins(): Promise<string[]> {
  const layouts = (await listProfiles())
    .filter((profile) => profile.enabled && profile.rules.length > 0)
    .map((profile) => profile.hostname);
  const guarded = (await listProtection()).filter((site) => site.enabled).map((site) => site.hostname);
  const hostnames = new Set([...layouts, ...(await listAutoStartSites()), ...guarded]);
  const origins = [...hostnames].map(originFor);
  const allowed = await Promise.all(origins.map(isAllowed));
  return origins.filter((_origin, index) => allowed[index]);
}

async function register(): Promise<void> {
  const matches = await automaticOrigins();
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [SCRIPT_ID] });

  if (matches.length === 0) {
    if (existing.length > 0) {
      await chrome.scripting.unregisterContentScripts({ ids: [SCRIPT_ID] });
    }
    return;
  }

  // Runs before the page is drawn, so the original layout does not flash up first.
  const script = { id: SCRIPT_ID, matches, js: ['content.js'], runAt: 'document_start' as const };
  if (existing.length > 0) await chrome.scripting.updateContentScripts([script]);
  else await chrome.scripting.registerContentScripts([script]);
}

let queue = Promise.resolve();

/** Makes the registered content script match the saved layouts and permissions. */
export function syncRegistration(): Promise<void> {
  queue = queue.then(register).catch((error: unknown) => {
    console.error('Layzen could not set up automatic layouts.', error);
  });
  return queue;
}
