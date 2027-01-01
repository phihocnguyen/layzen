import { useEffect, useState } from 'react';

import { CARD, LABEL, SECONDARY } from '../ui/styles';
import type { AllSitesAccess, SiteAccess } from './autoApplyAccess';

interface AutoApplyProps {
  hostname: string;
  access: SiteAccess;
  allSites?: AllSitesAccess;
}

/** Turns automatic layouts on or off for the current site. */
export function AutoApply({ hostname, access, allSites }: AutoApplyProps) {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  // Access to every website cannot be given back for one site only.
  const [everywhere, setEverywhere] = useState(false);

  useEffect(() => {
    allSites?.has().then(setEverywhere, () => {
      setEverywhere(false);
    });
  }, [allSites]);

  useEffect(() => {
    let active = true;
    access.isAllowed(hostname).then(
      (result) => {
        if (active) setAllowed(result);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [hostname, access]);

  function toggle(): void {
    setFailed(false);
    const change = allowed
      ? access.revoke(hostname).then((removed) => !removed)
      : access.allow(hostname);
    change.then(setAllowed, () => {
      setFailed(true);
    });
  }

  if (failed) {
    return <p className="text-sm text-amber-400">Automatic layouts can’t be changed here.</p>;
  }
  if (allowed === null) return null;

  return (
    <div className={CARD}>
      <h2 className={`${LABEL} mb-2`}>Automatic layout</h2>
      {allowed && (
        <p className="mb-2 text-xs text-emerald-300">Saved layouts apply automatically here.</p>
      )}
      {everywhere ? (
        <p className="text-xs text-slate-400">
          Layzen has access to all websites. Turn a site’s layout off in the dashboard.
        </p>
      ) : (
        <button type="button" onClick={toggle} className={`${SECONDARY} w-full py-2`}>
          {allowed ? 'Stop applying automatically' : 'Apply automatically on this site'}
        </button>
      )}
    </div>
  );
}
