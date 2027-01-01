import { getAdblock } from '../storage/adblock';

/** The ids of the rulesets in the manifest. */
export const RULESETS = ['easylist', 'abpvn'];

async function apply(): Promise<void> {
  const { enabled } = await getAdblock();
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
