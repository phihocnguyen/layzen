import { useState } from 'react';

import { getCaption, type Caption } from '../storage/caption';
import { getCaptionStyle, saveCaptionStyle } from '../storage/captionStyle';
import { CARD } from '../ui/styles';
import { Switch, SWITCH_ROW } from '../ui/Switch';
import { useStored } from '../ui/useStored';

interface LiveCaptionProps {
  tabId: number;
  set: (on: boolean) => Promise<{ ok: boolean }>;
}

function describe({ status, progress, source }: Caption): string {
  if (status === 'listening' && source === 'youtube') return 'Using this video’s own subtitles.';
  if (status === 'starting') return 'Starting…';
  if (status === 'loading') {
    return progress < 100
      ? `Preparing the models: ${String(progress)}%. They are downloaded only the first time.`
      : 'Starting the models…';
  }
  if (status === 'lagging') return 'This computer is falling behind. Some speech is skipped.';
  return 'Listening. Captions appear on the video.';
}

/** Which of the two lines to show. */
function Languages() {
  const style = useStored(getCaptionStyle);
  if (!style) return null;
  return (
    <div className="mt-2 space-y-2">
      {(['english', 'vietnamese'] as const).map((key) => (
        <label key={key} className={SWITCH_ROW}>
          {key === 'english' ? 'English' : 'Tiếng Việt'}
          <Switch
            checked={style[key]}
            onChange={(event) => {
              void saveCaptionStyle({ ...style, [key]: event.target.checked });
            }}
          />
        </label>
      ))}
    </div>
  );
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
      {!on && (
        <p className="mt-1 text-xs text-slate-400">
          Writes captions for English speech, with a Vietnamese translation.
        </p>
      )}
      <Languages />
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
