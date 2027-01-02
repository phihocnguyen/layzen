// Shows subtitle lines in step with the video, and has the English ones that are
// coming up translated ahead of time.
import type { Captions } from '../caption/overlay';
import { cueAt } from './cues';
import type { Subtitles } from './transcript';
import { videoId } from './videoId';

const AHEAD_SECONDS = 30;
const TICK_MS = 200;


export function follow(
  subtitles: Subtitles,
  captions: Captions,
  translate: (text: string) => Promise<string>,
  /** The page moved to another video. */
  moved: () => void,
): () => void {
  const translations = new Map<string, string>();
  let translating = false;
  // YouTube's own subtitles, if on, would sit under these.
  const hidden = document.head.appendChild(document.createElement('style'));
  hidden.textContent = '.ytp-caption-window-container { display: none !important; }';

  async function translateAhead(time: number): Promise<void> {
    if (translating || subtitles.vietnamese) return;
    const next = subtitles.english.find(
      (cue) => cue.end > time && cue.start < time + AHEAD_SECONDS && !translations.has(cue.text),
    );
    if (!next) return;
    translating = true;
    try {
      const result = await translate(next.text);
      // An empty answer is asked for again.
      if (result) translations.set(next.text, result);
    } finally {
      translating = false;
    }
  }

  const timer = window.setInterval(() => {
    if (videoId(location.href) !== subtitles.videoId) {
      stop();
      moved();
      return;
    }
    const player = document.getElementById('movie_player');
    const video = (player ?? document).querySelector('video');
    // The video's time is the advert's while one plays.
    if (!video || player?.classList.contains('ad-showing')) {
      captions.cue('', '');
      return;
    }
    const time = video.currentTime;
    const english = cueAt(subtitles.english, time)?.text ?? '';
    const vietnamese = subtitles.vietnamese
      ? (cueAt(subtitles.vietnamese, time)?.text ?? '')
      : (translations.get(english) ?? '');
    captions.cue(english, vietnamese);
    void translateAhead(time);
  }, TICK_MS);

  function stop(): void {
    window.clearInterval(timer);
    hidden.remove();
  }
  return stop;
}
