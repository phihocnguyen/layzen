import { useCallback, useEffect, useState } from 'react';

import { getProtection, saveProtection } from '../storage/protection';
import { CARD } from '../ui/styles';
import { useStored } from '../ui/useStored';
import type { SiteAccess } from './autoApplyAccess';

/** Turns pop-up and click-trap protection on for this site. */
export function ProtectSite({ hostname, access }: { hostname: string; access: SiteAccess }) {
  const protection = useStored(useCallback(() => getProtection(hostname), [hostname]));
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    access.isAllowed(hostname).then(setAllowed, () => {
      setAllowed(false);
    });
  }, [hostname, access, protection]);

  if (!protection) return null;

  function change(enabled: boolean): void {
    // Saved first, and access asked for in the same click: the popup may close meanwhile.
    void saveProtection(hostname, { enabled });
    if (enabled) {
      access.allow(hostname).then(setAllowed, () => {
        setAllowed(false);
      });
    }
  }

  return (
    <div className={CARD}>
      <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
        <input
          type="checkbox"
          className="size-4 accent-indigo-500"
          checked={protection.enabled}
          onChange={(event) => {
            change(event.target.checked);
          }}
        />
        Block pop-ups and click traps on this site
      </label>
      {protection.enabled && allowed === false && (
        <p className="mt-2 text-xs text-amber-400">
          Without access to this site, protection stops when the page reloads.
        </p>
      )}
    </div>
  );
}
