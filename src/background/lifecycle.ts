import { migrate } from '../storage/migrate';
import { syncRegistration } from './autoApply';

export function handleInstalled(): void {
  migrate()
    // An update clears registered content scripts, so register them again.
    .then(syncRegistration)
    .catch((error: unknown) => {
      console.error('Layzen could not prepare its storage.', error);
    });
}
