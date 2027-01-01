import type { Settings } from '../shared/types';
import { isSettings } from './validate';

const KEY = 'settings';

export const DEFAULT_SETTINGS: Readonly<Settings> = { enabled: true };

export async function getSettings(): Promise<Settings> {
  const stored = (await chrome.storage.local.get(KEY))[KEY];
  return isSettings(stored) ? stored : { ...DEFAULT_SETTINGS };
}

let pending: Promise<unknown> = Promise.resolve();

/** Updates made from the same context are applied one after another. */
export function updateSettings(changes: Partial<Settings>): Promise<Settings> {
  const update = pending.then(async () => {
    const settings = { ...(await getSettings()), ...changes };
    await chrome.storage.local.set({ [KEY]: settings });
    return settings;
  });
  pending = update.catch(() => undefined);
  return update;
}
