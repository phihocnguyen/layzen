const KEY = 'schemaVersion';

export type Migration = () => Promise<void>;

/**
 * `MIGRATIONS[0]` upgrades stored data from version 1 to 2, and so on.
 * Append only: released entries must never change.
 */
const MIGRATIONS: readonly Migration[] = [];

/** Brings stored data up to the version this build of the extension expects. */
export async function migrate(migrations: readonly Migration[] = MIGRATIONS): Promise<void> {
  const latest = migrations.length + 1;
  const stored: unknown = (await chrome.storage.local.get(KEY))[KEY];

  if (typeof stored !== 'number' || !Number.isInteger(stored) || stored < 1) {
    await chrome.storage.local.set({ [KEY]: latest });
    return;
  }

  // Data written by a newer build is left as it is.
  for (let version = stored; version < latest; version += 1) {
    await migrations[version - 1]?.();
    // Recorded after each step, so an interrupted upgrade resumes where it stopped.
    await chrome.storage.local.set({ [KEY]: version + 1 });
  }
}
