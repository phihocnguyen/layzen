// The one switch for removing adverts on every website.
export const ADBLOCK_KEY = 'adblock';

export interface Adblock {
  enabled: boolean;
}

export async function getAdblock(): Promise<Adblock> {
  const value: unknown = (await chrome.storage.local.get(ADBLOCK_KEY))[ADBLOCK_KEY];
  return {
    enabled:
      typeof value === 'object' && value !== null && 'enabled' in value && value.enabled === true,
  };
}

export async function saveAdblock(adblock: Adblock): Promise<void> {
  await chrome.storage.local.set({ [ADBLOCK_KEY]: adblock });
}
