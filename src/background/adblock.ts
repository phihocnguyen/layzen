import { getAdblock, isExcluded, saveAdblock } from '../storage/adblock';
import { syncRegistration } from './autoApply';

/** The one dynamic rule, which lets excluded sites through. */
const EXCEPTION_ID = 1;

/** The ids of the rulesets in the manifest. */
export const RULESETS = ['easylist', 'abpvn'];

async function apply(): Promise<void> {
  const { enabled, excluded } = await getAdblock();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [EXCEPTION_ID],
    addRules:
      excluded.length === 0
        ? []
        : [
            {
              id: EXCEPTION_ID,
              // Above every rule from the lists.
              priority: 3,
              action: { type: 'allowAllRequests' },
              condition: { requestDomains: excluded, resourceTypes: ['main_frame'] },
            },
          ],
  });
  await chrome.declarativeNetRequest.updateEnabledRulesets(
    enabled ? { enableRulesetIds: RULESETS } : { disableRulesetIds: RULESETS },
  );
}

let queue = Promise.resolve();

/** Makes the enabled rulesets match the switch. An update of Layzen resets them. */
export function syncAdblock(): Promise<void> {
  queue = queue.then(apply).catch((error: unknown) => {
    console.error('Layzen could not switch advert blocking.', error);
  });
  return queue;
}

/** Turns removal on or off for a site, then reloads its tab so that it shows. */
export async function setSiteRemoval({
  tabId,
  hostname,
  on,
}: {
  tabId: number;
  hostname: string;
  on: boolean;
}): Promise<null> {
  const adblock = await getAdblock();
  const host = hostname.toLowerCase();
  // Bringing a site back also drops the exception for a domain above it.
  const others = adblock.excluded.filter(
    (site) => !isExcluded({ ...adblock, excluded: [site] }, host),
  );
  await saveAdblock(on ? { enabled: true, excluded: others } : { excluded: [...others, host] });
  // The rules and scripts have to be in place before the page asks for anything.
  await Promise.all([syncAdblock(), syncRegistration()]);
  await chrome.tabs.reload(tabId, { bypassCache: true });
  return null;
}
