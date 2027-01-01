import { hidingCss, type HidingRules } from '../protect/hiding';
import { getAdblock, isExcluded } from '../storage/adblock';

let loading: Promise<HidingRules> | null = null;

function loadRules(): Promise<HidingRules> {
  loading ??= fetch(chrome.runtime.getURL('rules/hiding.json')).then(
    (response) => response.json() as Promise<HidingRules>,
  );
  return loading;
}

/** Hides or shows the advert elements of the frame that asked. */
export async function hideAdverts(
  { hidden }: { hidden: boolean },
  { tab, frameId, url }: chrome.runtime.MessageSender,
): Promise<null> {
  if (tab?.id === undefined || frameId === undefined || !url) return null;
  if (hidden) {
    const adblock = await getAdblock();
    // The exception is for the page in the tab, frames from elsewhere included.
    if (!adblock.enabled || isExcluded(adblock, new URL(tab.url ?? url).hostname)) return null;
  }
  const css = hidingCss(await loadRules(), new URL(url).hostname);
  if (!css) return null;
  // A user style sheet beats the page's own, and page security policies do not apply.
  const injection = { target: { tabId: tab.id, frameIds: [frameId] }, css, origin: 'USER' as const };
  await (hidden ? chrome.scripting.insertCSS(injection) : chrome.scripting.removeCSS(injection));
  return null;
}
