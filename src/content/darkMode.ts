import { createDarkMode } from '../dark/darkMode';
import { DARK_PREFIX, getDarkSite } from '../storage/darkMode';

/** Turns dark mode on and off as the setting for this site changes. */
export function watchDarkMode(hostname: string): () => void {
  const darkMode = createDarkMode();
  let stopped = false;

  async function apply(): Promise<void> {
    const { enabled } = await getDarkSite(hostname);
    if (!stopped) darkMode.set(enabled);
  }

  const onChanged = (changes: Record<string, unknown>) => {
    if (Object.keys(changes).some((key) => key.startsWith(DARK_PREFIX))) void apply();
  };
  chrome.storage.local.onChanged.addListener(onChanged);
  void apply();

  return () => {
    stopped = true;
    chrome.storage.local.onChanged.removeListener(onChanged);
    darkMode.stop();
  };
}
