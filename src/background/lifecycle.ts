import { migrate } from '../storage/migrate';
import { syncAdblock } from './adblock';
import { syncRegistration } from './autoApply';

export function handleInstalled({ reason }: chrome.runtime.InstalledDetails): void {
  if (reason === 'install') {
    void chrome.tabs.create({ url: chrome.runtime.getURL('options.html#welcome') });
  }
  void syncAdblock();
  migrate()
    // An update clears registered content scripts, so register them again.
    .then(syncRegistration)
    .catch((error: unknown) => {
      console.error('Layzen could not prepare its storage.', error);
    });
}
