// Seeking for the Cinema Mode bar, so it does not depend on the site's own controls.
const STEP = 10;

/** The part of the video that can be jumped to. Live streams expose only a window. */
function seekRange(video: HTMLVideoElement): { start: number; end: number } | null {
  const { seekable } = video;
  if (seekable.length === 0) return null;
  const start = seekable.start(0);
  const end = seekable.end(seekable.length - 1);
  return Number.isFinite(end) && end > start ? { start, end } : null;
}

export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  const rest = pad(total % 60);
  return hours ? `${String(hours)}:${pad(minutes)}:${rest}` : `${String(minutes)}:${rest}`;
}

export function createSeek(video: HTMLVideoElement, signal: AbortSignal): HTMLElement {
  const group = document.createElement('span');
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.className = 'seek';
  slider.setAttribute('aria-label', 'Seek');
  const time = document.createElement('output');

  const update = () => {
    const range = seekRange(video);
    slider.disabled = !range;
    if (!range) return;
    slider.min = String(range.start);
    slider.max = String(range.end);
    slider.value = String(video.currentTime);
    // A very long window is a live stream: show how far behind the present it is.
    time.textContent =
      video.duration > 12 * 3600 || !Number.isFinite(video.duration)
        ? `-${formatTime(range.end - video.currentTime)}`
        : `${formatTime(video.currentTime)} / ${formatTime(video.duration)}`;
  };
  const jump = (to: number) => {
    const range = seekRange(video);
    if (!range) return;
    video.currentTime = Math.min(range.end, Math.max(range.start, to));
    update();
  };
  const skip = (label: string, text: string, by: number) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => {
      jump(video.currentTime + by);
    });
    return button;
  };

  slider.addEventListener('input', () => {
    jump(Number(slider.value));
  });
  for (const event of ['timeupdate', 'durationchange', 'loadedmetadata', 'progress', 'seeking', 'seeked']) {
    video.addEventListener(event, update, { signal });
  }
  update();
  group.append(
    skip('Back 10 seconds', '−10s', -STEP),
    slider,
    skip('Forward 10 seconds', '+10s', STEP),
    time,
  );
  return group;
}
