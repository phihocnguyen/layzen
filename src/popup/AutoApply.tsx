import { useEffect, useState } from 'react';

import type { SiteAccess } from './autoApplyAccess';

interface AutoApplyProps {
  hostname: string;
  access: SiteAccess;
}

const BUTTON =
  'w-full cursor-pointer rounded bg-slate-800 px-3 py-2 text-sm font-medium hover:bg-slate-700';

/** Turns automatic layouts on or off for the current site. */
export function AutoApply({ hostname, access }: AutoApplyProps) {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);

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
    return <p className="mt-3 text-sm text-amber-400">Automatic layouts can’t be changed here.</p>;
  }
  if (allowed === null) return null;

  return (
    <div className="mt-3">
      {allowed && (
        <p className="mb-2 text-sm text-slate-300">Saved layouts apply automatically here.</p>
      )}
      <button type="button" onClick={toggle} className={BUTTON}>
        {allowed ? 'Stop applying automatically' : 'Apply automatically on this site'}
      </button>
    </div>
  );
}
