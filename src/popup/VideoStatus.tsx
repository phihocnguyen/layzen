import { useEffect, useState } from 'react';

import type { VideoState } from '../shared/messaging';

interface VideoStatusProps {
  detect: () => Promise<VideoState | null>;
}

const describe = (video: VideoState) =>
  video.found ? `Video found: ${video.label}` : 'No video found on this page.';

/** Says whether Layzen can see a video player. */
export function VideoStatus({ detect }: VideoStatusProps) {
  const [video, setVideo] = useState<VideoState | null>(null);

  useEffect(() => {
    let active = true;
    void detect().then((result) => {
      if (active) setVideo(result);
    });
    return () => {
      active = false;
    };
    // The page does not change while the popup is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return video && <p className="mt-3 text-sm break-words text-slate-300">{describe(video)}</p>;
}
