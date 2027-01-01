import { useEffect, useState } from 'react';

/**
 * Loads a value from storage and reloads it when storage changes.
 * `load` must be stable. The value is null until the first load.
 */
export function useStored<T>(load: () => Promise<T>): T | null {
  const [value, setValue] = useState<T | null>(null);

  useEffect(() => {
    let active = true;
    let latest = 0;
    function refresh(): void {
      const request = ++latest;
      load().then(
        (result) => {
          if (active && request === latest) setValue(result);
        },
        (error: unknown) => {
          console.error('Layzen could not read its storage.', error);
        },
      );
    }
    refresh();
    chrome.storage.local.onChanged.addListener(refresh);
    return () => {
      active = false;
      chrome.storage.local.onChanged.removeListener(refresh);
    };
  }, [load]);

  return value;
}
