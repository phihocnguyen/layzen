import { useCallback, useEffect, useState } from 'react';

import { getProfile, saveProfile } from '../storage/profiles';
import { CARD } from '../ui/styles';
import { Switch, SWITCH_ROW } from '../ui/Switch';
import { useStored } from '../ui/useStored';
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
  const saved = useStored(
    useCallback(async () => ({ profile: await getProfile(hostname) }), [hostname]),
  );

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
    allSites?.has().then(
      (result) => {
        if (active) setEverywhere(result);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [hostname, access, allSites]);

  if (failed) {
    return <p className="text-sm text-amber-400">Automatic layouts can’t be changed here.</p>;
  }
  if (allowed === null || !saved) return null;

  const { profile } = saved;
  const applying = allowed && profile?.enabled !== false;

  async function stop(): Promise<void> {
    // Asked again here: access may have been granted since the popup opened.
    const all = (await allSites?.has()) ?? false;
    setEverywhere(all);
    if (!all) setAllowed(!(await access.revoke(hostname)));
    else if (profile) await saveProfile({ ...profile, enabled: false });
  }

  function start(): Promise<void> {
    // Access is asked for first, while this still counts as the user's click.
    const granted = allowed ? Promise.resolve(true) : access.allow(hostname);
    return granted.then(async (result) => {
      setAllowed(result);
      if (result && profile && !profile.enabled) await saveProfile({ ...profile, enabled: true });
    });
  }

  function toggle(): void {
    setFailed(false);
    (applying ? stop() : start()).catch(() => {
      setFailed(true);
    });
  }

  return (
    <div className={CARD}>
      <label className={SWITCH_ROW}>
        Apply layout automatically
        <Switch
          checked={applying}
          // With access everywhere and nothing saved, there is nothing to switch off.
          disabled={applying && everywhere && !profile}
          onChange={toggle}
        />
      </label>
    </div>
  );
}
