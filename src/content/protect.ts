import { guardOverlays, type OverlayGuard } from '../protect/overlays';
import { sendToBackground } from '../shared/messaging';
import { getProtection, PROTECT_PREFIX, saveProtection } from '../storage/protection';
import { hideNotice, showNotice } from './notice';

/** Turns protection on and off as the setting for this site changes. */
export function watchProtection(hostname: string): () => void {
  let guard: OverlayGuard | null = null;
  let stopped = false;
  const root = () => document.documentElement;

  async function apply(): Promise<void> {
    const { enabled, allowed } = await getProtection(hostname);
    if (stopped) return;
    if (enabled) {
      root().setAttribute('data-layzen-allow', allowed.join(','));
      root().removeAttribute('data-layzen-guard');
      guard ??= guardOverlays();
      // The pop-up guard has to run in the page's world, which the background arranges.
      void sendToBackground('protect/guard', null);
    } else {
      release();
    }
  }

  function release(): void {
    if (!guard) return;
    guard.stop();
    guard = null;
    // The guard cannot be unloaded from the page, so it is told to stand aside.
    root().setAttribute('data-layzen-guard', 'off');
    root().removeAttribute('data-layzen-allow');
    hideNotice();
  }

  async function allow(host: string): Promise<void> {
    const { allowed } = await getProtection(hostname);
    await saveProtection(hostname, { allowed: [...new Set([...allowed, host])] });
  }

  const onBlocked = (event: Event) => {
    const { detail } = event as CustomEvent<unknown>;
    if (!guard || typeof detail !== 'string') return;
    let from = detail;
    try {
      from = new URL(detail).hostname || detail;
    } catch {
      // Shown as it is.
    }
    showNotice(`Layzen blocked a pop-up or redirect to ${from.slice(0, 100)}.`, {
      label: 'Allow',
      run: () => {
        void allow(from);
      },
    });
  };
  const onChanged = (changes: Record<string, unknown>) => {
    if (Object.keys(changes).some((key) => key.startsWith(PROTECT_PREFIX))) void apply();
  };
  window.addEventListener('layzen-blocked', onBlocked);
  chrome.storage.local.onChanged.addListener(onChanged);
  void apply();

  return () => {
    stopped = true;
    window.removeEventListener('layzen-blocked', onBlocked);
    chrome.storage.local.onChanged.removeListener(onChanged);
    release();
  };
}
