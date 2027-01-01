export function handleInstalled({ reason }: chrome.runtime.InstalledDetails): void {
  console.info(`Layzen service worker ready (${reason}).`);
}
