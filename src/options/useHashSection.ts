import { useSyncExternalStore } from 'react';

import { sectionFromHash, type Section } from './sections';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => {
    window.removeEventListener('hashchange', onChange);
  };
}

/** Keeps the open section in the URL, so reload and back/forward work. */
export function useHashSection(): Section {
  return useSyncExternalStore(subscribe, () => sectionFromHash(window.location.hash));
}
