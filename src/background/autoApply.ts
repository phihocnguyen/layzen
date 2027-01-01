import { originFor } from '../shared/origins';
import { listDarkSites } from '../storage/darkMode';
import { listProtection } from '../storage/protection';
import { listProfiles } from '../storage/profiles';

const SCRIPT_ID = 'layzen-layouts';
const GUARD_ID = 'layzen-guard';

async function isAllowed(origin: string): Promise<boolean> {
  try {
    return await chrome.permissions.contains({ origins: [origin] });
  } catch {
    // Some hostnames cannot be written as a match pattern.
    return false;
  }
}

async function allowedOrigins(hostnames: Iterable<string>): Promise<string[]> {
  const origins = [...new Set(hostnames)].map(originFor);
  const allowed = await Promise.all(origins.map(isAllowed));
  return origins.filter((_origin, index) => allowed[index]);
}

/** Sites with something to do on load, and that the user has allowed Layzen to access. */
async function automaticSites(): Promise<{ content: string[]; guard: string[] }> {
  const layouts = (await listProfiles())
    .filter((profile) => profile.enabled && profile.rules.length > 0)
    .map((profile) => profile.hostname);
  const guarded = (await listProtection()).filter((site) => site.enabled).map((site) => site.hostname);
  const dark = (await listDarkSites()).filter((site) => site.enabled).map((site) => site.hostname);
  return {
    content: await allowedOrigins([...layouts, ...guarded, ...dark]),
    guard: await allowedOrigins(guarded),
  };
}

/** Registers, updates or removes one script so that it runs on exactly `matches`. */
async function registerOn(
  id: string,
  matches: string[],
  script: { js: string[]; world?: 'MAIN' },
): Promise<void> {
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [id] });

  if (matches.length === 0) {
    if (existing.length > 0) await chrome.scripting.unregisterContentScripts({ ids: [id] });
    return;
  }

  // Runs before the page is drawn, so the original layout does not flash up first.
  const full = { id, matches, runAt: 'document_start' as const, ...script };
  if (existing.length > 0) await chrome.scripting.updateContentScripts([full]);
  else await chrome.scripting.registerContentScripts([full]);
}

async function register(): Promise<void> {
  const { content, guard } = await automaticSites();
  await registerOn(SCRIPT_ID, content, { js: ['content.js'] });
  await registerOn(GUARD_ID, guard, { js: ['guard.js'], world: 'MAIN' });
}

let queue = Promise.resolve();

/** Makes the registered content script match the saved layouts and permissions. */
export function syncRegistration(): Promise<void> {
  queue = queue.then(register).catch((error: unknown) => {
    console.error('Layzen could not set up automatic layouts.', error);
  });
  return queue;
}
