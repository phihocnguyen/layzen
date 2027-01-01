import { useCallback, useEffect, useState } from 'react';

import { getCinemaSettings, saveCinemaSettings } from '../storage/cinemaSettings';
import { CARD } from '../ui/styles';
import { useStored } from '../ui/useStored';
import type { SiteAccess } from './autoApplyAccess';

/** Whether Cinema Mode starts by itself on this site. That needs access to the site. */
export function CinemaAuto({ hostname, access }: { hostname: string; access: SiteAccess }) {
  const settings = useStored(useCallback(() => getCinemaSettings(hostname), [hostname]));
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    access.isAllowed(hostname).then(setAllowed, () => {
      setAllowed(false);
    });
  }, [hostname, access, settings]);

  if (!settings) return null;

  function change(autoStart: boolean): void {
    // Saved first, and access asked for in the same click: the popup may close meanwhile.
    void saveCinemaSettings(hostname, { autoStart });
    if (autoStart) {
      access.allow(hostname).then(setAllowed, () => {
        setAllowed(false);
      });
    }
  }

  return (
    <label className={`${CARD} flex cursor-pointer items-center gap-2 text-xs text-slate-300`}>
      <input
        type="checkbox"
        className="size-4 accent-indigo-500"
        checked={settings.autoStart && allowed}
        onChange={(event) => {
          change(event.target.checked);
        }}
      />
      Start Cinema Mode automatically on this site
    </label>
  );
}
