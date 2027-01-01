import { useEffect, useState } from 'react';

import { getAdblock, isExcluded } from '../storage/adblock';
import { CARD, SECONDARY } from '../ui/styles';
import { Switch, SWITCH_ROW } from '../ui/Switch';
import { useStored } from '../ui/useStored';
import type { AllSitesAccess } from './autoApplyAccess';

interface RemoveBannersProps {
  hostname: string;
  access: AllSitesAccess;
  /** Saves the choice for this site and reloads the page. */
  apply: (on: boolean) => Promise<unknown>;
  onPageChanged: () => void;
}

/**
 * One switch for the site being looked at. Turning it on also turns removal on,
 * which covers every website; turning it off leaves only this site alone.
 */
export function RemoveBanners({ hostname, access, apply, onPageChanged }: RemoveBannersProps) {
  const adblock = useStored(getAdblock);
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    access.has().then(setAllowed, () => {
      setAllowed(false);
    });
  }, [access]);

  if (!adblock) return null;

  const on = adblock.enabled && !isExcluded(adblock, hostname);

  function request(): Promise<boolean> {
    return access
      .request()
      .catch(() => false)
      .then((granted) => {
        setAllowed(granted);
        return granted;
      });
  }

  function toggle(next: boolean): void {
    // Both are started in the same click. Closing the popup would dismiss the prompt.
    const applied = apply(next);
    const granted = next ? request() : Promise.resolve(true);
    void Promise.all([applied, granted]).then(([, allGranted]) => {
      if (allGranted) onPageChanged();
    });
  }

  return (
    <div className={CARD}>
      <label className={SWITCH_ROW}>
        Remove banners
        <Switch
          checked={on}
          onChange={(event) => {
            toggle(event.target.checked);
          }}
        />
      </label>
      {on && allowed !== false && (
        <p className="mt-2 text-xs text-emerald-300">
          Banners are removed. Switch off to leave this site alone.
        </p>
      )}
      {adblock.enabled && !on && (
        <p className="mt-2 text-xs text-slate-400">This site is left as it is.</p>
      )}
      {on && allowed === false && (
        <>
          <p className="my-2 text-xs text-amber-400">
            Banner requests are blocked. To hide the empty boxes too, allow access to all websites.
          </p>
          <button
            type="button"
            className={`${SECONDARY} w-full py-2`}
            onClick={() => void request()}
          >
            Allow on all websites
          </button>
        </>
      )}
    </div>
  );
}
