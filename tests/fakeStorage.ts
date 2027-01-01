import { vi } from 'vitest';

// Chrome returns object keys sorted, not in the order they were written.
function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => [key, sortKeys(item)]),
  );
}

/** Replaces `chrome.storage.local` with an in-memory copy and returns its contents. */
export function stubStorage(initial: Record<string, unknown> = {}): Map<string, unknown> {
  const data = new Map(Object.entries(initial));
  const listeners = new Set<(changes: Record<string, unknown>) => void>();
  const changed = (names: string[]) => {
    const changes = Object.fromEntries(names.map((name) => [name, {}]));
    listeners.forEach((listener) => {
      listener(changes);
    });
  };
  const local = {
    onChanged: {
      addListener: (listener: (changes: Record<string, unknown>) => void) => {
        listeners.add(listener);
      },
      removeListener: (listener: (changes: Record<string, unknown>) => void) => {
        listeners.delete(listener);
      },
    },
    get: (key: string | null) =>
      Promise.resolve(
        Object.fromEntries([...data].filter(([name]) => key === null || name === key)),
      ),
    set: (items: Record<string, unknown>) => {
      for (const [name, value] of Object.entries(items)) data.set(name, sortKeys(structuredClone(value)));
      changed(Object.keys(items));
      return Promise.resolve();
    },
    remove: (key: string) => {
      data.delete(key);
      changed([key]);
      return Promise.resolve();
    },
  };
  vi.stubGlobal('chrome', { storage: { local } });
  return data;
}
