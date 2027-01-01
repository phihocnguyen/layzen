import { useEffect, useState } from 'react';

import { getAdblock, saveAdblock } from '../storage/adblock';
import { CARD, PRIMARY, SECONDARY } from '../ui/styles';
import { useStored } from '../ui/useStored';
import type { AllSitesAccess } from './autoApplyAccess';

/** The switch that blocks and hides adverts on every website. */
export function RemoveBanners({ access }: { access: AllSitesAccess }) {
  const adblock = useStored(getAdblock);
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    access.has().then(setAllowed, () => {
      setAllowed(false);
    });
  }, [access]);

  if (!adblock) return null;

  function request(): void {
    access.request().then(setAllowed, () => {
      setAllowed(false);
    });
  }

  function toggle(enabled: boolean): void {
    // Saved first, and access asked for in the same click: the popup may close meanwhile.
    void saveAdblock({ enabled });
    if (enabled) request();
  }

  return (
    <div className={CARD}>
      <button
        type="button"
        className={`${adblock.enabled ? SECONDARY : PRIMARY} w-full py-2`}
        onClick={() => {
          toggle(!adblock.enabled);
        }}
      >
        {adblock.enabled ? 'Stop removing banners' : 'Remove banners'}
      </button>
      {adblock.enabled && allowed !== false && (
        <p className="mt-2 text-xs text-emerald-300">Adverts are removed on every website.</p>
      )}
      {adblock.enabled && allowed === false && (
        <>
          <p className="my-2 text-xs text-amber-400">
            Advert requests are blocked. To hide the empty boxes too, allow access to all websites.
          </p>
          <button type="button" className={`${SECONDARY} w-full py-2`} onClick={request}>
            Allow on all websites
          </button>
        </>
      )}
    </div>
  );
}
