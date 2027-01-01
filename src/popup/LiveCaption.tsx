import { useState } from 'react';

import { getCaption, type Caption } from '../storage/caption';
import { CARD } from '../ui/styles';
import { Switch, SWITCH_ROW } from '../ui/Switch';
import { useStored } from '../ui/useStored';

interface LiveCaptionProps {
  tabId: number;
  set: (on: boolean) => Promise<{ ok: boolean }>;
}

function describe({ status, progress }: Caption): string {
  if (status === 'starting') return 'Starting…';
  if (status === 'loading') {
    return progress < 100
      ? `Downloading the speech model: ${String(progress)}%. This happens once.`
      : 'Loading the speech model…';
  }
  if (status === 'lagging') return 'This computer is falling behind. Some speech is skipped.';
  return 'Listening. Captions appear on the video.';
}

/** Captions written from the sound of this tab, on this computer. */
export function LiveCaption({ tabId, set }: LiveCaptionProps) {
  const caption = useStored(getCaption);
  const [failed, setFailed] = useState(false);

  if (!caption) return null;

  const on = caption.tabId === tabId;

  function apply(next: boolean): void {
    setFailed(false);
    void set(next).then(({ ok }) => {
      setFailed(!ok);
    });
  }

  return (
    <div className={CARD}>
      <label className={SWITCH_ROW}>
        Live Caption
        <Switch
          checked={on}
          onChange={(event) => {
            apply(event.target.checked);
          }}
        />
      </label>
      {!on && <p className="mt-1 text-xs text-slate-400">Writes captions for English speech.</p>}
      {on && <p className="mt-2 text-xs text-emerald-300">{describe(caption)}</p>}
      {!on && caption.tabId !== null && (
        <p className="mt-2 text-xs text-slate-400">Captions are on in another tab.</p>
      )}
      {caption.status === 'error' && (
        <p role="alert" className="mt-2 text-xs text-amber-400">
          {caption.message}
        </p>
      )}
      {failed && (
        <p role="alert" className="mt-2 text-xs text-amber-400">
          That did not work. Reload Layzen on the chrome://extensions page, then try again.
        </p>
      )}
    </div>
  );
}
