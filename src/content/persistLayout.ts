import type { Session } from '../editor/session';
import type { StyleRule } from '../shared/types';
import { deleteProfile, getProfile, saveProfile } from '../storage/profiles';

export interface Layout {
  /** Brings the page up to date with what is saved for its site. */
  sync: () => Promise<void>;
  /** Stops saving. Call this before discarding the session. */
  stop: () => void;
}

/** Keeps a session's changes saved as the profile of one site. */
export function persistLayout(session: Session, hostname: string): Layout {
  // What storage holds, as far as this page knows.
  let stored = JSON.stringify([]);
  let enabled = true;
  // Set while the page has changes that storage refused.
  let unsaved = false;
  let loading = false;
  let queue = Promise.resolve();

  /** Runs reads and writes one at a time, in the order they were asked for. */
  function enqueue(task: () => Promise<void>): Promise<void> {
    queue = queue.then(task).catch((error: unknown) => {
      console.error('Layzen could not access the saved layout.', error);
    });
    return queue;
  }

  // Takes the rules as an argument: the session may be discarded before the write runs.
  async function write(rules: readonly StyleRule[]): Promise<void> {
    unsaved = true;
    if (rules.length === 0) await deleteProfile(hostname);
    else await saveProfile({ hostname, enabled, rules: [...rules], updatedAt: Date.now() });
    unsaved = false;
  }

  const stop = session.subscribe(() => {
    if (loading) return;
    const { rules } = session.getState();
    const next = JSON.stringify(rules);
    if (next === stored) return;
    stored = next;
    void enqueue(() => write(rules));
  });

  function sync(): Promise<void> {
    return enqueue(async () => {
      // Reading now would replace newer changes with an old copy, so try saving them instead.
      if (unsaved) {
        await write(session.getState().rules);
        return;
      }
      const profile = await getProfile(hostname);
      const rules = profile?.rules ?? [];
      enabled = profile?.enabled ?? true;
      // Loading again would needlessly clear the undo history.
      const next = JSON.stringify(rules);
      if (next === stored) return;
      stored = next;
      loading = true;
      try {
        session.load(rules);
      } finally {
        loading = false;
      }
    });
  }

  return { sync, stop };
}
