import { originFor } from '../shared/origins';
import { getAdblock, isExcluded } from '../storage/adblock';
import { listDarkSites } from '../storage/darkMode';
import { listProtection } from '../storage/protection';
import { listProfiles } from '../storage/profiles';

const SCRIPT_ID = 'layzen-layouts';
const GUARD_ID = 'layzen-guard';
const HIDE_ID = 'layzen-hide';
const ALL_SITES = '*://*/*';
const YOUTUBE_ID = 'layzen-youtube';
const YOUTUBE_HOSTS = [
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'www.youtube-nocookie.com',
];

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
  script: { js: string[]; world?: 'MAIN'; allFrames?: boolean },
): Promise<boolean> {
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [id] });

  if (matches.length === 0) {
    if (existing.length > 0) await chrome.scripting.unregisterContentScripts({ ids: [id] });
    return false;
  }

  // Runs before the page is drawn, so the original layout does not flash up first.
  const full = { id, matches, runAt: 'document_start' as const, ...script };
  if (existing.length > 0) await chrome.scripting.updateContentScripts([full]);
  else await chrome.scripting.registerContentScripts([full]);
  return existing.length === 0;
}

/** Registration only reaches pages loaded from now on, so open tabs are done here. */
async function hideInOpenTabs(): Promise<void> {
  const tabs = await chrome.tabs.query({ url: ALL_SITES });
  await Promise.all(
    tabs.map(async ({ id }) => {
      if (id === undefined) return;
      const target = { tabId: id, allFrames: true };
      // Some pages, such as the Web Store, refuse scripts.
      await chrome.scripting.executeScript({ target, files: ['hide.js'] }).catch(() => undefined);
    }),
  );
}

async function register(): Promise<void> {
  const { content, guard } = await automaticSites();
  await registerOn(SCRIPT_ID, content, { js: ['content.js'] });
  await registerOn(GUARD_ID, guard, { js: ['guard.js'], world: 'MAIN' });
  const adblock = await getAdblock();
  const removing = adblock.enabled && (await isAllowed(ALL_SITES));
  const youtube = removing ? YOUTUBE_HOSTS.filter((host) => !isExcluded(adblock, host)) : [];
  await registerOn(YOUTUBE_ID, youtube.map(originFor), {
    js: ['youtube.js'],
    world: 'MAIN',
    allFrames: true,
  });
  const hide = removing ? [ALL_SITES] : [];
  const added = await registerOn(HIDE_ID, hide, { js: ['hide.js'], allFrames: true });
  // Not waited for: one tab that never answers would hold up everything after this.
  if (added) void hideInOpenTabs().catch(() => undefined);
}

let queue = Promise.resolve();

/** Makes the registered content script match the saved layouts and permissions. */
export function syncRegistration(): Promise<void> {
  queue = queue.then(register).catch((error: unknown) => {
    console.error('Layzen could not set up automatic layouts.', error);
  });
  return queue;
}
