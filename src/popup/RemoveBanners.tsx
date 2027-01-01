import { useEffect, useState } from 'react';

import { getAdblock, isExcluded } from '../storage/adblock';
import { CARD, SECONDARY } from '../ui/styles';
import { Switch, SWITCH_ROW } from '../ui/Switch';
import { useStored } from '../ui/useStored';
import type { AllSitesAccess } from './autoApplyAccess';

interface RemoveBannersProps {
  hostname: string;
  access: AllSitesAccess;
  /** Saves a switch and reloads the page. */
  apply: (scope: 'all' | 'site', on: boolean) => Promise<{ ok: boolean }>;
}

/** Banner removal on every website, with a switch to leave this site alone. */
export function RemoveBanners({ hostname, access, apply }: RemoveBannersProps) {
  const adblock = useStored(getAdblock);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    access.has().then(setAllowed, () => {
      setAllowed(false);
    });
  }, [access]);

  if (!adblock) return null;

  const here = !isExcluded(adblock, hostname);
  const on = adblock.enabled && here;

  function request(): Promise<boolean> {
    return access
      .request()
      .catch(() => false)
      .then((granted) => {
        setAllowed(granted);
        return granted;
      });
  }

  function toggle(scope: 'all' | 'site', next: boolean): void {
    // The popup stays open, so the switch is seen to move and any prompt survives.
    setFailed(false);
    void apply(scope, next).then(({ ok }) => {
      setFailed(!ok);
    });
    // Asked for in the same click, or Chrome will not ask.
    if (next) void request();
  }

  return (
    <div className={CARD}>
      <label className={SWITCH_ROW}>
        Remove banners
        <Switch
          checked={adblock.enabled}
          onChange={(event) => {
            toggle('all', event.target.checked);
          }}
        />
      </label>
      {adblock.enabled && (
        <label className={`${SWITCH_ROW} mt-3`}>
          On this site
          <Switch
            checked={here}
            onChange={(event) => {
              toggle('site', event.target.checked);
            }}
          />
        </label>
      )}
      {failed && (
        <p role="alert" className="mt-2 text-xs text-amber-400">
          That did not work. Reload Layzen on the chrome://extensions page, then try again.
        </p>
      )}
      {on && allowed !== false && (
        <p className="mt-2 text-xs text-emerald-300">Banners are removed.</p>
      )}
      {adblock.enabled && !here && (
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
