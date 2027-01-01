import { useCallback, useEffect, useState } from 'react';

import { getDarkSite, saveDarkSite } from '../storage/darkMode';
import { CARD } from '../ui/styles';
import { useStored } from '../ui/useStored';
import type { SiteAccess } from './autoApplyAccess';

interface DarkSiteProps {
  hostname: string;
  access: SiteAccess;
}

/** The dark mode switch for this site. */
export function DarkSite({ hostname, access }: DarkSiteProps) {
  const site = useStored(useCallback(() => getDarkSite(hostname), [hostname]));
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    access.isAllowed(hostname).then(setAllowed, () => {
      setAllowed(false);
    });
  }, [hostname, access, site]);

  if (!site) return null;

  function change(enabled: boolean): void {
    // Saved first, and access asked for in the same click: the popup may close meanwhile.
    void saveDarkSite(hostname, enabled);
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
          className="size-4 accent-blue-500"
          checked={site.enabled}
          onChange={(event) => {
            change(event.target.checked);
          }}
        />
        Dark mode on this site
      </label>
      {site.enabled && allowed === false && (
        <p className="mt-2 text-xs text-amber-400">
          Without access to this site, dark mode stops when the page reloads.
        </p>
      )}
    </div>
  );
}
