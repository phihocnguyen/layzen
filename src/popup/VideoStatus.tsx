import { useEffect, useState } from 'react';

import type { VideoState } from '../shared/messaging';
import { CARD, LABEL, SECONDARY } from '../ui/styles';

export interface VideoControls {
  detect: () => Promise<VideoState | null>;
  /** Starts picking on the page. The popup has to close for that. */
  pick: () => void;
  forget: () => Promise<VideoState | null>;
}

const BUTTON = `${SECONDARY} mt-2 w-full py-2`;

function describe(video: VideoState): string {
  if (!video.found) return 'No video found on this page.';
  return `${video.manual ? 'Your chosen video' : 'Video found'}: ${video.label}`;
}

/** Says which video player Layzen sees, and lets the user correct it. */
export function VideoStatus({ controls }: { controls: VideoControls }) {
  const [video, setVideo] = useState<VideoState | null>(null);

  useEffect(() => {
    let active = true;
    void controls.detect().then((result) => {
      if (active) setVideo(result);
    });
    return () => {
      active = false;
    };
    // The page does not change while the popup is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={CARD}>
      <h2 className={LABEL}>Video</h2>
      {video && <p className="mt-1 text-xs break-words text-slate-300">{describe(video)}</p>}
      {video?.manual ? (
        <button
          type="button"
          className={BUTTON}
          onClick={() => void controls.forget().then(setVideo)}
        >
          Use automatic detection
        </button>
      ) : (
        <button type="button" className={BUTTON} onClick={controls.pick}>
          Choose video manually
        </button>
      )}
    </div>
  );
}
