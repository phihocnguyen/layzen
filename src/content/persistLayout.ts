import type { Session } from '../editor/session';
import type { StyleRule } from '../shared/types';
import { deleteProfile, getProfile, saveProfile } from '../storage/profiles';

/** Equal for equal rules. Chrome reorders object keys in storage, so order is ignored. */
const fingerprint = (rules: readonly StyleRule[]): string =>
  JSON.stringify(
    rules.map((rule) => [rule.selector, Object.entries(rule.declarations).sort()]),
  );

export interface Layout {
  /**
   * Brings the page up to date with what is saved for its site. A disabled
   * layout is shown only while it is being edited.
   */
  sync: (forEditing?: boolean) => Promise<void>;
  /** Stops saving. Call this before discarding the session. */
  stop: () => void;
}

/** Keeps a session's changes saved as the profile of one site. */
export function persistLayout(
  session: Session,
  hostname: string,
  isEditing: () => boolean = () => false,
): Layout {
  // The rules the page shows, as far as storage is concerned.
  let shown = fingerprint([]);
  let loading = false;
  // Set while the page has changes that storage refused.
  let unsaved = false;
  let pendingWrites = 0;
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
    // Editing a disabled layout turns it back on.
    else await saveProfile({ hostname, enabled: true, rules: [...rules], updatedAt: Date.now() });
    unsaved = false;
  }

  const stop = session.subscribe(() => {
    if (loading) return;
    const { rules } = session.getState();
    const next = fingerprint(rules);
    if (next === shown) return;
    shown = next;
    pendingWrites += 1;
    void enqueue(() =>
      write(rules).finally(() => {
        pendingWrites -= 1;
      }),
    );
  });

  function sync(forEditing = isEditing()): Promise<void> {
    return enqueue(async () => {
      // Reading now would replace newer changes with an old copy, so try saving them instead.
      if (unsaved) {
        await write(session.getState().rules);
        return;
      }
      const profile = await getProfile(hostname);
      // Newer changes are still waiting to be written.
      if (pendingWrites > 0) return;
      const rules = profile && (profile.enabled || forEditing) ? profile.rules : [];
      // Loading again would needlessly clear the undo history.
      const next = fingerprint(rules);
      if (next === shown) return;
      shown = next;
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
