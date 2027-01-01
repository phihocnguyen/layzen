import { guardOverlays, type OverlayGuard } from '../protect/overlays';
import { getProtection, PROTECT_PREFIX } from '../storage/protection';

/** Turns protection on and off as the setting for this site changes. */
export function watchProtection(hostname: string): () => void {
  let guard: OverlayGuard | null = null;
  let stopped = false;

  async function apply(): Promise<void> {
    const { enabled } = await getProtection(hostname);
    if (stopped) return;
    if (enabled) {
      guard ??= guardOverlays();
    } else {
      guard?.stop();
      guard = null;
    }
  }

  const onChanged = (changes: Record<string, unknown>) => {
    if (Object.keys(changes).some((key) => key.startsWith(PROTECT_PREFIX))) void apply();
  };
  chrome.storage.local.onChanged.addListener(onChanged);
  void apply();

  return () => {
    stopped = true;
    chrome.storage.local.onChanged.removeListener(onChanged);
    guard?.stop();
  };
}
