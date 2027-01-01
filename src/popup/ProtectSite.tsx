import { useCallback, useEffect, useState } from 'react';

import { getProtection, saveProtection } from '../storage/protection';
import { CARD, SECONDARY } from '../ui/styles';
import { useStored } from '../ui/useStored';
import type { SiteAccess } from './autoApplyAccess';

interface ProtectSiteProps {
  hostname: string;
  access: SiteAccess;
  removeBanners: () => Promise<unknown>;
  onPageChanged: () => void;
}

/** Banner removal, and pop-up and click-trap protection, for this site. */
export function ProtectSite({ hostname, access, removeBanners, onPageChanged }: ProtectSiteProps) {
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

  function remove(): void {
    // Started first, and access asked for in the same click, so the removal can be kept.
    const started = removeBanners();
    const granted = access.allow(hostname).catch(() => false);
    void Promise.all([started, granted]).then(onPageChanged);
  }

  return (
    <div className={CARD}>
      <button type="button" className={`${SECONDARY} mb-3 w-full py-2`} onClick={remove}>
        Remove a banner
      </button>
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
