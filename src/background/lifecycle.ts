import { migrate } from '../storage/migrate';

export function handleInstalled(): void {
  migrate().catch((error: unknown) => {
    console.error('Layzen could not prepare its storage.', error);
  });
}
