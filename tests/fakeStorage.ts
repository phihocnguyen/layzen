import { vi } from 'vitest';

/** Replaces `chrome.storage.local` with an in-memory copy and returns its contents. */
export function stubStorage(initial: Record<string, unknown> = {}): Map<string, unknown> {
  const data = new Map(Object.entries(initial));
  const local = {
    get: (key: string | null) =>
      Promise.resolve(
        Object.fromEntries([...data].filter(([name]) => key === null || name === key)),
      ),
    set: (items: Record<string, unknown>) => {
      for (const [name, value] of Object.entries(items)) data.set(name, structuredClone(value));
      return Promise.resolve();
    },
    remove: (key: string) => {
      data.delete(key);
      return Promise.resolve();
    },
  };
  vi.stubGlobal('chrome', { storage: { local } });
  return data;
}
